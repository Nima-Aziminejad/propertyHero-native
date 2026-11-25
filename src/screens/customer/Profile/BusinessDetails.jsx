import React, {useEffect, useMemo, useState} from 'react';
import {
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    View,
} from 'react-native';
import {useDispatch, useSelector} from 'react-redux';
import {useForm} from 'react-hook-form';
import {yupResolver} from '@hookform/resolvers/yup';
import {MaterialCommunityIcons, MaterialIcons} from '@expo/vector-icons';
import {s, vs} from 'react-native-size-matters';
import {showMessage} from 'react-native-flash-message';
import * as yup from 'yup';

import AppButton from '../../../components/buttons/AppButton';
import AppText from '../../../components/texts/AppText';
import AppTextInputController from '../../../components/inputs/AppTextInputController';
import {customerApi} from '../../../api';
import {selectAuthUser, setUser} from '../../../store/reducers/authSlice';
import {AppColors} from '../../../styles/colors';
import {
    sharedPaddingBottom,
    sharedPaddingHorizontal,
    sharedPaddingTop,
} from '../../../styles/sharedStyles';

const schema = yup.object({
    company_name: yup
        .string()
        .trim()
        .max(255, 'Company name is too long')
        .required('Company name is required'),
    company_address: yup
        .string()
        .trim()
        .max(1000, 'Company address is too long')
        .required('Company address is required'),
    company_email: yup
        .string()
        .trim()
        .email('Enter a valid company email')
        .max(255, 'Company email is too long')
        .nullable(),
    company_phone: yup
        .string()
        .trim()
        .max(30, 'Company phone is too long')
        .nullable(),
}).required();

const BusinessDetails = ({navigation, route}) => {
    const user = useSelector(selectAuthUser);
    const dispatch = useDispatch();
    const [isSubmitting, setIsSubmitting] = useState(false);

    const business = user ? user.businessDetails : route.params?.info;

    const defaultValues = useMemo(() => ({
        company_name: business?.company_name || '',
        company_address: business?.company_address || '',
        company_email: business?.company_email || '',
        company_phone: business?.company_phone || '',
    }), [business]);

    const {
        control,
        handleSubmit,
        setError,
        reset,
        formState: {isDirty},
    } = useForm({
        resolver: yupResolver(schema),
        defaultValues,
        reValidateMode: 'onChange',
    });

    useEffect(() => {
        if (!isDirty && !isSubmitting) reset(defaultValues);
    }, [defaultValues, isDirty, isSubmitting, reset]);

    const applyServerErrors = (errors) => {
        if (!errors || typeof errors !== 'object') {
            return;
        }

        Object.entries(errors).forEach(([field, messages]) => {
            const message = Array.isArray(messages) ? messages[0] : messages;

            if (message) {
                setError(field, {
                    type: 'server',
                    message,
                });
            }
        });
    };

    const submit = async (values) => {
        try {
            setIsSubmitting(true);

            const response = await customerApi.updateBusinessDetails({
                company_name: values.company_name.trim(),
                company_address: values.company_address.trim(),
                company_email: values.company_email?.trim() || null,
                company_phone: values.company_phone?.trim() || null,
            });

            if (!response?.user) {
                throw new Error('The server did not return the updated customer profile.');
            }

            dispatch(setUser(response.user));

            showMessage({
                message: response.message || 'Business details updated successfully.',
                type: 'success',
            });

            navigation.goBack();
        } catch (error) {
            applyServerErrors(error?.errors);

            showMessage({
                message: error?.message || 'Unable to update business details.',
                type: 'danger',
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <View style={styles.container}>
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >

                <View style={styles.field}>
                    <View style={styles.labelContainer}>
                        <MaterialIcons
                            name="domain"
                            size={s(18)}
                            color={AppColors.medGray}
                        />
                        <AppText style={styles.label}>Company name</AppText>
                    </View>
                    <AppTextInputController
                        control={control}
                        name="company_name"
                        placeholder="Company name"
                        editable={!isSubmitting}
                        autoCapitalize="words"
                        returnKeyType="next"
                        style={styles.inputStyle}
                    />
                </View>

                <View style={styles.field}>
                    <View style={styles.labelContainer}>
                        <MaterialCommunityIcons
                            name="office-building-marker-outline"
                            size={s(18)}
                            color={AppColors.medGray}
                        />
                        <AppText style={styles.label}>Company address</AppText>
                    </View>
                    <AppTextInputController
                        control={control}
                        name="company_address"
                        placeholder="Company address"
                        editable={!isSubmitting}
                        autoCapitalize="sentences"
                        multiline
                        numberOfLines={4}
                        style={styles.inputStyle}
                    />
                </View>

                <View style={styles.field}>
                    <View style={styles.labelContainer}>
                        <MaterialIcons
                            name="email"
                            size={s(18)}
                            color={AppColors.medGray}
                        />
                        <AppText style={styles.label}>Company email</AppText>
                    </View>
                    <AppTextInputController
                        control={control}
                        name="company_email"
                        placeholder="Company email"
                        editable={!isSubmitting}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoCorrect={false}
                        returnKeyType="next"
                        style={styles.inputStyle}
                    />
                </View>

                <View style={styles.field}>
                    <View style={styles.labelContainer}>
                        <MaterialIcons
                            name="phone"
                            size={s(18)}
                            color={AppColors.medGray}
                        />
                        <AppText style={styles.label}>Company phone</AppText>
                    </View>
                    <AppTextInputController
                        control={control}
                        name="company_phone"
                        placeholder="Company phone"
                        editable={!isSubmitting}
                        keyboardType="phone-pad"
                        style={styles.inputStyle}
                    />
                </View>

                <AppButton
                    title={isSubmitting ? 'Saving...' : 'Save business details'}
                    loading={isSubmitting}
                    disabled={isSubmitting || !isDirty}
                    onPress={handleSubmit(submit)}
                    style={styles.saveButton}
                />
            </ScrollView>
        </View>
    );
};

export default BusinessDetails;

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
        paddingHorizontal: sharedPaddingHorizontal,
        paddingTop: sharedPaddingTop,
        paddingBottom: sharedPaddingBottom + s(12),
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: vs(20),
    },
    headerIcon: {
        width: s(42),
        height: s(42),
        borderRadius: s(21),
        backgroundColor: '#FFF1EB',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: s(11),
    },
    headerTextBox: {
        flex: 1,
    },
    title: {
        color: AppColors.second,
        fontSize: s(17),
    },
    subtitle: {
        color: AppColors.medGray,
        fontSize: s(11.5),
        lineHeight: s(16),
        marginTop: vs(2),
    },
    field: {
        marginBottom: vs(4),
    },
    labelContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: vs(5),
        paddingLeft: s(5),
    },
    label: {
        color: AppColors.medGray,
        fontSize: s(12),
        paddingLeft: s(5),
    },
    inputStyle:{
        height: s(38),
        borderRadius: s(5),
        paddingVertical: s(1),
        fontSize: s(14),
    },
    addressInput: {
        minHeight: vs(92),
        paddingTop: vs(11),
    },
    saveButton: {
        marginTop: vs(14),
    },
});