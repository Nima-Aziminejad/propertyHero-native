import {useActiveScreenEffect} from '../../../hooks/useActiveScreenEffect';
import React, {useCallback, useMemo, useRef, useState} from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Image,
    Keyboard,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';
import {Feather} from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import {s, vs} from 'react-native-size-matters';

import {customerApi} from '../../../api';
import AppButton from '../../../components/buttons/AppButton';
import AppTextInput from '../../../components/inputs/AppTextInput';
import AppText from '../../../components/texts/AppText';
import {AppColors} from '../../../styles/colors';
import {
    sharedPaddingBottom,
    sharedPaddingHorizontal,
    sharedPaddingTop,
} from '../../../styles/sharedStyles';
import {File} from 'expo-file-system';
import {showMessage} from 'react-native-flash-message';

const makeSessionToken = () => `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

const CustomerQuoteCreate = ({navigation}) => {
    const [services, setServices] = useState([]);
    const [serviceId, setServiceId] = useState('');
    const [showServices, setShowServices] = useState(false);
    const [address, setAddress] = useState('');
    const [apartmentNumber, setApartmentNumber] = useState('');
    const [selectedAddress, setSelectedAddress] = useState(null);
    const [addressSuggestions, setAddressSuggestions] = useState([]);
    const [addressLoading, setAddressLoading] = useState(false);
    const [note, setNote] = useState('');
    const [photos, setPhotos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);

    const sessionTokenRef = useRef(makeSessionToken());
    const addressTimerRef = useRef(null);
    const addressAbortRef = useRef(null);

    const addressEdited = useRef(false);
    useActiveScreenEffect(useCallback(() => {
        const controller = new AbortController();

        (async () => {
            try {
                const result = await customerApi.quoteMeta({signal: controller.signal});
                if (controller.signal.aborted) return;
                setServices(result.services);
                setError(null);

                if (!addressEdited.current) {
                    setAddress(result.defaultAddress?.address || '');
                    setApartmentNumber(result.defaultAddress?.apartment_number || '');
                    setSelectedAddress(result.defaultAddress || null);
                }
            } catch (requestError) {
                if (requestError?.name !== 'AbortError' && requestError?.code !== 'REQUEST_ABORTED') {
                    setError(requestError?.message || 'Unable to prepare the quote form.');
                }
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        })();

        return () => {
            controller.abort();
            addressAbortRef.current?.abort();
            clearTimeout(addressTimerRef.current);
        };
    }, []));

    const selectedService = useMemo(
        () => services.find((service) => String(service.id) === String(serviceId)),
        [serviceId, services]
    );

    const searchAddress = useCallback((value) => {
        addressEdited.current = true;
        setAddress(value);

        if (selectedAddress && value !== selectedAddress.address) {
            setSelectedAddress(null);
        }

        clearTimeout(addressTimerRef.current);
        addressAbortRef.current?.abort();
        setAddressSuggestions([]);

        if (value.trim().length < 4) {
            setAddressLoading(false);
            return;
        }

        addressTimerRef.current = setTimeout(async () => {
            const controller = new AbortController();
            addressAbortRef.current = controller;
            setAddressLoading(true);

            try {
                const suggestions = await customerApi.searchAddresses({
                    input: value.trim(),
                    sessionToken: sessionTokenRef.current,
                    signal: controller.signal,
                });
                setAddressSuggestions(suggestions);
            } catch (requestError) {
                if (requestError?.name !== 'AbortError' && requestError?.code !== 'REQUEST_ABORTED') {
                    setError(requestError?.message || 'Unable to search addresses.');
                }
            } finally {
                if (addressAbortRef.current === controller) {
                    setAddressLoading(false);
                }
            }
        }, 350);
    }, [selectedAddress]);

    const selectAddress = useCallback(async (suggestion) => {
        Keyboard.dismiss();
        setAddressSuggestions([]);
        setAddressLoading(true);
        setError(null);

        try {
            const details = await customerApi.getAddressDetails({
                placeId: suggestion.place_id,
                sessionToken: sessionTokenRef.current,
            });

            if (!details) {
                throw new Error('Unable to read the selected address.');
            }

            setSelectedAddress(details);
            setAddress(details.address || suggestion.description || '');
            sessionTokenRef.current = makeSessionToken();
        } catch (requestError) {
            setError(requestError?.message || 'Unable to verify the selected address.');
        } finally {
            setAddressLoading(false);
        }
    }, []);

    const addPhotos = useCallback(async () => {
        if (photos.length >= 10) {
            Alert.alert('Photo limit', 'You can attach up to 10 photos.');
            return;
        }

        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
            Alert.alert('Permission required', 'Photo library permission is required to attach images.');
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsMultipleSelection: true,
            selectionLimit: 10 - photos.length,
            allowsEditing: false,
            quality: 0.8,
        });

        if (result.canceled) {
            return;
        }

        const selected = (result.assets || []).filter((item) => item?.uri);
        setPhotos((current) => [...current, ...selected].slice(0, 10));
    }, [photos.length]);

    const removePhoto = useCallback((index) => {
        setPhotos((current) => current.filter((_, itemIndex) => itemIndex !== index));
    }, []);

    const submit = useCallback(async () => {
        setError(null);

        if (!serviceId) {
            setError('Please select a cleaning service.');
            return;
        }

        if (
            !selectedAddress?.google_place_id
            || !selectedAddress?.postcode
            || selectedAddress?.latitude === null
            || selectedAddress?.latitude === undefined
            || selectedAddress?.longitude === null
            || selectedAddress?.longitude === undefined
        ) {
            setError('Please select a valid address from the address suggestions.');
            return;
        }

        if (!note.trim()) {
            setError('Please describe the service you need.');
            return;
        }

        const formData = new FormData();
        formData.append('service_id', String(serviceId));
        formData.append('address', selectedAddress.address || address);
        formData.append('apartment_number', apartmentNumber.trim());
        formData.append('postcode', String(selectedAddress.postcode));
        formData.append('suburb', selectedAddress.suburb || '');
        formData.append('googlePlaceId', selectedAddress.google_place_id);
        formData.append('latitude', String(selectedAddress.latitude));
        formData.append('longitude', String(selectedAddress.longitude));
        formData.append('note', note.trim());

        photos.forEach((photo, index) => {
            if (!photo?.uri) {
                return;
            }
            const fallbackExt = photo.mimeType === 'image/png' ? 'png' : 'jpg';
            const fileName = photo.fileName || `quote-photo-${index + 1}.${fallbackExt}`;
            const imageFile = new File(photo.uri);
            if (!imageFile.exists) {
                throw new Error(`Photo ${index + 1} is no longer available.`);
            }
            formData.append('photos[]', imageFile, fileName);
        });

        setSubmitting(true);

        try {
            const quote = await customerApi.createQuote({formData});
            showMessage({
                message: 'Your quote request has been sent.',
                description: 'Property Hero will review your request.',
                type: 'success',
                icon: 'success',
                duration: 3500
            });
            navigation.replace('CustomerQuoteDetails', {quoteId: quote.id});
        } catch (requestError) {
            const message = requestError?.message || 'Unable to create this quote.';
            showMessage({
                message,
                type: 'danger',
                icon: 'danger',
                duration: 3500
            });
            setError(requestError?.message || 'Unable to send your quote request.');
        } finally {
            setSubmitting(false);
        }
    }, [address, apartmentNumber, navigation, note, photos, selectedAddress, serviceId]);

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color={AppColors.primary} />
            </View>
        );
    }

    return (
        <KeyboardAvoidingView
            style={styles.keyboardView}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={Platform.OS === 'ios' ? vs(80) : 0}
        >
            <ScrollView
                style={styles.container}
                contentContainerStyle={styles.content}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                <AppText variant="bold" style={styles.heading}>Create New Quote Request</AppText>
                <AppText style={styles.subheading}>
                    Tell us what you need
                </AppText>

                {error ? (
                    <View style={styles.errorBox}>
                        <AppText style={styles.errorText}>{error}</AppText>
                    </View>
                ) : null}

                <AppText variant="bold" style={styles.label}>Service *</AppText>
                <TouchableOpacity
                    style={styles.select}
                    onPress={() => setShowServices((current) => !current)}
                    activeOpacity={0.75}
                >
                    <AppText style={selectedService ? styles.selectText : styles.placeholderText}>
                        {selectedService?.name || 'Select a cleaning service'}
                    </AppText>
                    <Feather name={showServices ? 'chevron-up' : 'chevron-down'} size={20} color={AppColors.second} />
                </TouchableOpacity>

                {showServices ? (
                    <View style={styles.optionsBox}>
                        {services.map((service) => (
                            <TouchableOpacity
                                key={service.id}
                                style={styles.option}
                                onPress={() => {
                                    setServiceId(service.id);
                                    setShowServices(false);
                                }}
                            >
                                <AppText style={styles.optionText}>{service.name}</AppText>
                            </TouchableOpacity>
                        ))}
                    </View>
                ) : null}

                <AppText variant="bold" style={styles.label}>Service Address *</AppText>
                <View>
                    <AppTextInput
                        style={styles.address}
                        value={address}
                        onChangeText={searchAddress}
                        placeholder="Start typing your address"
                        autoCapitalize="words"
                    />
                    {addressLoading ? (
                        <ActivityIndicator color={AppColors.primary} style={styles.addressLoader} />
                    ) : null}
                </View>

                {addressSuggestions.length > 0 ? (
                    <View style={styles.suggestionsBox}>
                        {addressSuggestions.map((suggestion) => (
                            <TouchableOpacity
                                key={suggestion.place_id}
                                style={styles.suggestion}
                                onPress={() => selectAddress(suggestion)}
                            >
                                <Feather name="map-pin" size={17} color={AppColors.primary} />
                                <View style={styles.suggestionTextWrap}>
                                    <AppText style={styles.suggestionMain}>
                                        {suggestion.main_text || suggestion.description}
                                    </AppText>
                                    {suggestion.secondary_text ? (
                                        <AppText style={styles.suggestionSecondary}>
                                            {suggestion.secondary_text}
                                        </AppText>
                                    ) : null}
                                </View>
                            </TouchableOpacity>
                        ))}
                    </View>
                ) : null}

                <AppText variant="bold" style={styles.label}>Apartment / Unit</AppText>
                <AppTextInput
                    value={apartmentNumber}
                    style={styles.address}
                    onChangeText={value => { addressEdited.current = true; setApartmentNumber(value); }}
                    placeholder="Optional"
                />

                <AppText variant="bold" style={styles.label}>What do you need? *</AppText>
                <AppTextInput
                    value={note}
                    onChangeText={setNote}
                    placeholder="Describe the property, cleaning requirements and anything we should know..."
                    multiline
                    textAlignVertical="top"
                    style={styles.notesInput}
                    maxLength={5000}
                />

                <View style={styles.photoHeader}>
                    <View style={styles.photoHeadingWrap}>
                        <AppText variant="bold" style={styles.label}>Photos</AppText>
                        <AppText style={styles.photoHint}>{photos.length}/10 attached</AppText>
                    </View>
                    <TouchableOpacity style={styles.addPhotoButton} onPress={addPhotos}>
                        <Feather name="image" size={18} color={AppColors.primary} />
                        <AppText style={styles.addPhotoText}>Add Photos</AppText>
                    </TouchableOpacity>
                </View>

                {photos.length ? (
                    <FlatList
                        horizontal
                        data={photos}
                        keyExtractor={(item, index) => `${item.uri}-${index}`}
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.photoList}
                        renderItem={({item, index}) => (
                            <View style={styles.photoItem}>
                                <Image source={{uri: item.uri}} style={styles.photo} />
                                <TouchableOpacity style={styles.removePhoto} onPress={() => removePhoto(index)}>
                                    <Feather name="x" size={16} color={AppColors.white} />
                                </TouchableOpacity>
                            </View>
                        )}
                    />
                ) : null}

                <AppButton
                    title="Send Quote Request"
                    onPress={submit}
                    loading={submitting}
                    disabled={submitting}
                    style={styles.submitButton}
                />
            </ScrollView>
        </KeyboardAvoidingView>

    );
};

export default CustomerQuoteCreate;

const styles = StyleSheet.create({
    keyboardView: {
        flex: 1,
        backgroundColor: AppColors.white,
    },
    container: {flex: 1, backgroundColor: AppColors.white},
    content: {
        paddingHorizontal: sharedPaddingHorizontal,
        paddingTop: sharedPaddingTop,
        paddingBottom: sharedPaddingBottom + vs(20),
    },
    center: {flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: AppColors.white},
    heading: {fontSize: s(20), color: AppColors.second},
    subheading: {fontSize: s(13), color: AppColors.medGray, marginTop: vs(4), marginBottom: vs(18)},
    label: {fontSize: s(13), color: AppColors.second, marginBottom: vs(7)},
    select: {
        minHeight: vs(38),
        borderWidth: 1,
        borderColor: AppColors.border,
        borderRadius: s(4),
        paddingHorizontal: s(15),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: vs(10),
    },
    selectText: {fontSize: s(14), color: AppColors.black},
    placeholderText: {fontSize: s(14), color: AppColors.medGray},
    optionsBox: {
        borderWidth: 1,
        borderColor: AppColors.blueGray,
        borderRadius: s(12),
        marginTop: -vs(4),
        marginBottom: vs(12),
        overflow: 'hidden',
    },
    address: {
        minHeight: vs(38),
        borderWidth: 1,
        borderColor: AppColors.border,
        borderRadius: s(4),
        paddingHorizontal: s(15),
    },
    option: {paddingHorizontal: s(14), paddingVertical: vs(11), borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: AppColors.blueGray},
    optionText: {fontSize: s(14)},
    addressLoader: {position: 'absolute', right: s(18), top: vs(13)},
    suggestionsBox: {
        marginTop: -vs(5),
        marginBottom: vs(12),
        borderWidth: 1,
        borderColor: AppColors.blueGray,
        borderRadius: s(12),
        overflow: 'hidden',
    },
    suggestion: {flexDirection: 'row', gap: s(10), padding: s(12), borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: AppColors.blueGray},
    suggestionTextWrap: {flex: 1},
    suggestionMain: {fontSize: s(13), color: AppColors.second},
    suggestionSecondary: {fontSize: s(11), color: AppColors.medGray, marginTop: vs(2)},
    notesInput: {height: vs(130), borderRadius: s(14), paddingTop: vs(12)},
    errorBox: {backgroundColor: `${AppColors.red}10`, borderRadius: s(10), padding: s(10), marginBottom: vs(14)},
    errorText: {fontSize: s(12), color: AppColors.red},
    photoHeader: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: vs(4)},
    photoHeadingWrap: {flex: 1},
    photoHint: {fontSize: s(11), color: AppColors.medGray, marginTop: -vs(3)},
    addPhotoButton: {flexDirection: 'row', alignItems: 'center', gap: s(6), padding: s(8)},
    addPhotoText: {fontSize: s(12), color: AppColors.primary},
    photoList: {paddingVertical: vs(10)},
    photoItem: {marginRight: s(10)},
    photo: {width: s(92), height: s(92), borderRadius: s(10), backgroundColor: AppColors.lightGray},
    removePhoto: {position: 'absolute', top: s(5), right: s(5), width: s(24), height: s(24), borderRadius: s(12), backgroundColor: `${AppColors.black}B8`, alignItems: 'center', justifyContent: 'center'},
    submitButton: {marginTop: vs(22)},
});
