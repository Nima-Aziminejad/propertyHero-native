import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import {useDispatch, useSelector} from 'react-redux';
import {Controller, useForm} from 'react-hook-form';
import {yupResolver} from '@hookform/resolvers/yup';
import {showMessage} from 'react-native-flash-message';
import {Ionicons} from '@expo/vector-icons';
import {s, vs} from 'react-native-size-matters';
import * as yup from 'yup';

import AppButton from '../../../components/buttons/AppButton';
import AppText from '../../../components/texts/AppText';
import AppTextInput from '../../../components/inputs/AppTextInput';
import AppTextInputController from '../../../components/inputs/AppTextInputController';
import {customerApi} from '../../../api';
import {selectAuthUser, setUser} from '../../../store/reducers/authSlice';
import {AppColors} from '../../../styles/colors';
import {
    sharedPaddingBottom,
    sharedPaddingHorizontal,
    sharedPaddingTop,
} from '../../../styles/sharedStyles';

const profileSchema = yup.object({
    name: yup.string().trim().max(100, 'First name is too long').required('First name is required'),
    family: yup.string().trim().max(100, 'Last name is too long').required('Last name is required'),
    phone: yup.string().trim().max(30, 'Phone number is too long').nullable(),
    gender: yup.string().oneOf(['', 'male', 'female', 'unspecified']).nullable(),
    apartment_number: yup.string().trim().max(50, 'Unit number is too long').nullable(),
    address: yup.string().trim().required('Address is required'),
    google_place_id: yup.string().trim().required('Please select an address from the suggestions'),
}).required();

const createSessionToken = () => {
    // Google Places session tokens must be URL-safe and no longer than
    // 36 characters. A UUID-style token satisfies those requirements.
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (character) => {
        const random = Math.floor(Math.random() * 16);
        const value = character === 'x' ? random : ((random & 0x3) | 0x8);

        return value.toString(16);
    });
};

const genderOptions = [
    {label: 'Male', value: 'male'},
    {label: 'Female', value: 'female'},
    {label: 'Unspecified', value: 'unspecified'},
];

const EditCustomerProfile = ({navigation}) => {
    const user = useSelector(selectAuthUser);
    const dispatch = useDispatch();

    const initialAddress = user?.default_address || null;
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSearching, setIsSearching] = useState(false);
    const [isResolvingAddress, setIsResolvingAddress] = useState(false);
    const [suggestions, setSuggestions] = useState([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [selectedAddress, setSelectedAddress] = useState(initialAddress);
    const [sessionToken, setSessionToken] = useState(createSessionToken);
    const searchAbortRef = useRef(null);
    const detailsAbortRef = useRef(null);
    const suppressNextSearchRef = useRef(false);

    const defaultValues = useMemo(() => ({
        name: user?.name || '',
        family: user?.family || '',
        email: user?.email || '',
        phone: user?.phone || '',
        gender: user?.gender || 'unspecified',
        apartment_number: initialAddress?.apartment_number || user?.apartment_number || '',
        address: initialAddress?.address || user?.address || '',
        google_place_id: initialAddress?.google_place_id || '',
        postcode: initialAddress?.postcode || user?.postcode || '',
    }), [user, initialAddress]);

    const {
        control,
        handleSubmit,
        setError,
        setValue,
        reset,
        getValues,
        watch,
        formState: {errors, isDirty},
    } = useForm({
        resolver: yupResolver(profileSchema),
        reValidateMode: 'onChange',
        defaultValues,
    });

    useEffect(() => {
        if (isDirty || isSubmitting) return;
        if (getValues('address') !== defaultValues.address || getValues('google_place_id') !== defaultValues.google_place_id) {
            suppressNextSearchRef.current = true;
        }
        searchAbortRef.current?.abort();
        detailsAbortRef.current?.abort();
        setIsSearching(false);
        setIsResolvingAddress(false);
        setSuggestions([]);
        setShowSuggestions(false);
        setSelectedAddress(initialAddress);
        reset(defaultValues);
    }, [defaultValues, initialAddress, isDirty, isSubmitting, reset, getValues]);

    const addressQuery = watch('address');
    const selectedPlaceId = watch('google_place_id');
    const postcode = watch('postcode');

    useEffect(() => {
        if (suppressNextSearchRef.current) {
            suppressNextSearchRef.current = false;
            return undefined;
        }

        const query = String(addressQuery || '').trim();

        if (query === String(selectedAddress?.address || '').trim() && selectedPlaceId) {
            setSuggestions([]);
            setShowSuggestions(false);
            return undefined;
        }

        if (selectedPlaceId) {
            setValue('google_place_id', '', {shouldDirty: true, shouldValidate: true});
            setValue('postcode', '', {shouldDirty: true});
            setSelectedAddress(null);
        }

        if (query.length < 4) {
            searchAbortRef.current?.abort();
            setSuggestions([]);
            setShowSuggestions(false);
            setIsSearching(false);
            return undefined;
        }

        const timer = setTimeout(async () => {
            searchAbortRef.current?.abort();
            const controller = new AbortController();
            searchAbortRef.current = controller;

            try {
                setIsSearching(true);
                const results = await customerApi.searchAddresses({
                    input: query,
                    sessionToken,
                    signal: controller.signal,
                });

                if (controller.signal.aborted) return;
                setSuggestions(results);
                setShowSuggestions(true);
            } catch (error) {
                if (error?.name !== 'AbortError') {
                    setSuggestions([]);
                    setShowSuggestions(false);
                    showMessage({
                        message: error?.message || 'Unable to search addresses.',
                        type: 'danger',
                    });
                }
            } finally {
                if (!controller.signal.aborted) {
                    setIsSearching(false);
                }
            }
        }, 350);

        return () => clearTimeout(timer);
    }, [addressQuery, selectedAddress, selectedPlaceId, sessionToken, setValue]);

    useEffect(() => () => {
        searchAbortRef.current?.abort();
        detailsAbortRef.current?.abort();
    }, []);

    const selectSuggestion = async (suggestion) => {
        searchAbortRef.current?.abort();
        setIsSearching(false);
        detailsAbortRef.current?.abort();
        const controller = new AbortController();
        detailsAbortRef.current = controller;

        try {
            setIsResolvingAddress(true);
            setShowSuggestions(false);
            setSuggestions([]);

            const address = await customerApi.getAddressDetails({
                placeId: suggestion.place_id,
                sessionToken,
                signal: controller.signal,
            });

            if (!address?.google_place_id) {
                throw new Error('Google did not return complete address details.');
            }

            suppressNextSearchRef.current = true;
            setSelectedAddress(address);
            setValue('address', address.address, {shouldDirty: true, shouldValidate: true});
            setValue('google_place_id', address.google_place_id, {shouldDirty: true, shouldValidate: true});
            setValue('postcode', address.postcode || '', {shouldDirty: true});
        } catch (error) {
            if (error?.name !== 'AbortError' && error?.code !== 'REQUEST_ABORTED') {
                setSelectedAddress(null);
                setValue('google_place_id', '', {shouldDirty: true, shouldValidate: true});
                setValue('postcode', '', {shouldDirty: true});
                showMessage({
                    message: error?.message || 'Unable to verify that address.',
                    type: 'danger',
                });
            }
        } finally {
            if (!controller.signal.aborted) {
                setIsResolvingAddress(false);
            }
        }
    };

    const applyServerErrors = (serverErrors) => {
        if (!serverErrors || typeof serverErrors !== 'object') {
            return;
        }

        Object.entries(serverErrors).forEach(([field, messages]) => {
            const formField = field === 'address' ? 'address' : field;
            const message = Array.isArray(messages) ? messages[0] : messages;

            if (message) {
                setError(formField, {type: 'server', message});
            }
        });
    };

    const submitProfile = async (formData) => {
        if (!formData.google_place_id) {
            setError('address', {
                type: 'manual',
                message: 'Please select an address from the suggestions.',
            });
            return;
        }

        try {
            setIsSubmitting(true);

            const response = await customerApi.updateProfile({
                name: formData.name.trim(),
                family: formData.family.trim(),
                phone: formData.phone?.trim() || null,
                gender: formData.gender || 'unspecified',
                apartment_number: formData.apartment_number?.trim() || null,
                google_place_id: formData.google_place_id,
            });

            if (!response?.user) {
                throw new Error('The server did not return the updated profile.');
            }

            dispatch(setUser(response.user));
            setSessionToken(createSessionToken());

            showMessage({
                message: response.message || 'Profile updated successfully.',
                type: 'success',
            });

            navigation.goBack();
        } catch (error) {
            applyServerErrors(error?.errors);
            showMessage({
                message: error?.message || 'Unable to update your profile.',
                type: 'danger',
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <View
            style={styles.flex}
        >
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                <View>
                    <AppText style={styles.label}>First name</AppText>
                    <AppTextInputController
                        control={control}
                        name="name"
                        placeholder="First name"
                        editable={!isSubmitting}
                        autoCapitalize="words"
                        returnKeyType="next"
                        style={styles.inputStyle}
                    />
                </View>
                <View>
                    <AppText style={styles.label}>Last name</AppText>
                    <AppTextInputController
                        control={control}
                        name="family"
                        placeholder="Last name"
                        editable={!isSubmitting}
                        autoCapitalize="words"
                        returnKeyType="next"
                        style={styles.inputStyle}
                    />
                </View>
                <AppText style={styles.label}>Address</AppText>
                <View style={styles.addressInputWrapper}>
                    <Controller
                        control={control}
                        name="address"
                        render={({field: {value, onChange, onBlur}}) => (
                            <AppTextInput
                                value={value}
                                onChangeText={onChange}
                                onBlur={() => {
                                    onBlur();
                                    setTimeout(() => setShowSuggestions(false), 180);
                                }}
                                onFocus={() => {
                                    if (suggestions.length > 0) {
                                        setShowSuggestions(true);
                                    }
                                }}
                                placeholder="Start typing your street address"
                                editable={!isSubmitting && !isResolvingAddress}
                                autoCapitalize="words"
                                error={!!errors.address || !!errors.google_place_id}
                                style={styles.addressInput}
                            />
                        )}
                    />
                    {(isSearching || isResolvingAddress) && (
                        <ActivityIndicator style={styles.addressSpinner} size="small" color={AppColors.primary}/>
                    )}
                </View>

                {(errors.address || errors.google_place_id) && (
                    <AppText style={styles.errorText}>
                        {errors.address?.message || errors.google_place_id?.message}
                    </AppText>
                )}

                {showSuggestions && (
                    <View style={styles.suggestionsBox}>
                        {suggestions.length > 0 ? suggestions.map((suggestion, index) => (
                            <Pressable
                                key={suggestion.place_id}
                                style={[
                                    styles.suggestionRow,
                                    index < suggestions.length - 1 && styles.suggestionBorder,
                                ]}
                                onPress={() => selectSuggestion(suggestion)}
                            >
                                <Ionicons name="location-outline" size={s(18)} color={AppColors.primary}/>
                                <View style={styles.suggestionTextBox}>
                                    <Text style={styles.suggestionMain} numberOfLines={1}>
                                        {suggestion.main_text || suggestion.description}
                                    </Text>
                                    {!!suggestion.secondary_text && (
                                        <Text style={styles.suggestionSecondary} numberOfLines={2}>
                                            {suggestion.secondary_text}
                                        </Text>
                                    )}
                                </View>
                            </Pressable>
                        )) : !isSearching && (
                            <View style={styles.emptySuggestion}>
                                <Text style={styles.emptySuggestionText}>No Australian addresses found.</Text>
                            </View>
                        )}
                    </View>
                )}

                {!!selectedPlaceId && !!selectedAddress && (
                    <View style={styles.verifiedBox}>
                        <Ionicons name="checkmark-circle" size={s(18)} color="#21845A"/>
                        <Text style={styles.verifiedText}>Google address verified</Text>
                    </View>
                )}

                <AppText style={styles.label}>Unit / apartment number</AppText>
                <AppTextInputController
                    control={control}
                    name="apartment_number"
                    placeholder="Optional"
                    editable={!isSubmitting}
                    style={styles.inputStyle}
                />


                <AppText style={styles.label}>Phone</AppText>
                <AppTextInputController
                    control={control}
                    name="phone"
                    placeholder="Phone number"
                    editable={!isSubmitting}
                    keyboardType="phone-pad"
                    style={styles.inputStyle}
                />

                <AppText style={styles.label}>Gender</AppText>
                <Controller
                    control={control}
                    name="gender"
                    render={({field: {value, onChange}}) => (
                        <View style={styles.genderRow}>
                            {genderOptions.map((option) => {
                                const selected = value === option.value;
                                return (
                                    <TouchableOpacity
                                        key={option.value}
                                        style={[styles.genderOption, selected && styles.genderOptionSelected]}
                                        disabled={isSubmitting}
                                        onPress={() => onChange(selected ? '' : option.value)}
                                    >
                                        <Text style={[styles.genderText, selected && styles.genderTextSelected]}>
                                            {option.label}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    )}
                />

                <AppButton
                    title={isSubmitting ? 'Saving...' : 'Save profile'}
                    loading={isSubmitting}
                    disabled={isSubmitting || isResolvingAddress || !isDirty || !selectedPlaceId || !postcode}
                    onPress={handleSubmit(submitProfile)}
                    style={styles.saveButton}
                />
            </ScrollView>
        </View>
    );
};

export default EditCustomerProfile;

const styles = StyleSheet.create({
    flex: {flex: 1},
    scrollContent: {
        flexGrow: 1,
        paddingHorizontal: sharedPaddingHorizontal,
        paddingTop: sharedPaddingTop,
        paddingBottom: sharedPaddingBottom,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: vs(16),
    },
    sectionIcon: {
        width: s(38),
        height: s(38),
        borderRadius: s(19),
        backgroundColor: '#FFF1EB',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: s(10),
    },
    headerTextBox: {flex: 1},
    sectionTitle: {fontSize: s(17), color: AppColors.second},
    sectionSubtitle: {fontSize: s(11.5), color: AppColors.medGray, marginTop: vs(2), lineHeight: s(16)},
    row: {flexDirection: 'row', gap: s(8)},
    halfField: {flex: 1},
    label: {fontSize: s(12), color: AppColors.second, marginLeft: s(5), marginBottom: vs(5)},
    inputStyle:{
        height: s(38),
        borderRadius: s(5),
        paddingVertical: s(1),
        fontSize: s(14),
    },
    divider: {height: s(1), backgroundColor: AppColors.blueGray, marginVertical: vs(18)},
    genderRow: {flexDirection: 'row', gap: s(8), marginBottom: vs(10)},
    genderOption: {
        flex: 1,
        minHeight: vs(32),
        borderWidth: s(1),
        borderColor: AppColors.border,
        borderRadius: s(5),
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: AppColors.white,
    },
    genderOptionSelected: {borderColor: AppColors.primary, backgroundColor: '#FFF1EB'},
    genderText: {fontSize: s(12), color: AppColors.medGray, fontWeight: '600'},
    genderTextSelected: {color: AppColors.primary},
    addressInputWrapper: {position: 'relative'},
    addressInput: {
        height: s(38),
        borderRadius: s(5),
        paddingLeft: s(4),
        fontSize: s(14),
        paddingRight: s(22)
    },
    addressSpinner: {position: 'absolute', right: s(15), top: vs(13)},
    errorText: {color: AppColors.red, fontSize: s(12), marginTop: -vs(7), marginBottom: vs(7), marginLeft: s(12)},
    suggestionsBox: {
        marginTop: -vs(5),
        marginBottom: vs(12),
        borderWidth: s(1),
        borderColor: AppColors.border,
        borderRadius: s(12),
        backgroundColor: AppColors.white,
        overflow: 'hidden',
        elevation: 4,
        shadowColor: AppColors.black,
        shadowOpacity: 0.12,
        shadowOffset: {width: 0, height: 3},
        shadowRadius: 6,
    },
    suggestionRow: {flexDirection: 'row', alignItems: 'flex-start', padding: s(12)},
    suggestionBorder: {borderBottomWidth: s(1), borderBottomColor: AppColors.blueGray},
    suggestionTextBox: {flex: 1, marginLeft: s(9)},
    suggestionMain: {fontSize: s(13), color: AppColors.second, fontWeight: '600'},
    suggestionSecondary: {fontSize: s(11), color: AppColors.medGray, marginTop: vs(2), lineHeight: s(15)},
    emptySuggestion: {padding: s(14), alignItems: 'center'},
    emptySuggestionText: {fontSize: s(12), color: AppColors.medGray},
    verifiedBox: {flexDirection: 'row', alignItems: 'center', marginTop: -vs(4), marginBottom: vs(12), marginLeft: s(5)},
    verifiedText: {fontSize: s(11.5), color: '#21845A', marginLeft: s(5), fontWeight: '600'},
    locationNote: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        backgroundColor: '#F2F5FA',
        borderRadius: s(12),
        padding: s(12),
        marginBottom: vs(18),
    },
    locationNoteText: {flex: 1, marginLeft: s(8), fontSize: s(11), color: AppColors.second, lineHeight: s(16)},
    saveButton: {marginTop: vs(2)},
});