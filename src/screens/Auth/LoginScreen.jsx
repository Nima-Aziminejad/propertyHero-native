import React, { useState } from 'react';
import {
    Image,
    StyleSheet,
    View,
    KeyboardAvoidingView,
    ScrollView, Platform,
} from 'react-native';
import { s, vs } from 'react-native-size-matters';
import { useDispatch } from 'react-redux';
import { showMessage } from 'react-native-flash-message';
import * as yup from 'yup';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';

import AppTextInputController from '../../components/inputs/AppTextInputController';
import AppSafeView from '../../components/views/AppSafeView';
import AppText from '../../components/texts/AppText';
import AppButton from '../../components/buttons/AppButton';

import { sharedPaddingHorizontal } from '../../styles/sharedStyles';
import { AppColors } from '../../styles/colors';
import { IMAGES } from '../../constants/image-paths';
import { IS_IOS } from '../../constants/constants';
import {setSession,} from '../../store/reducers/authSlice';
import { api } from '../../api/client';

const loginSchema = yup.object({
    email: yup
        .string()
        .trim()
        .email('Invalid email')
        .required('Email is required'),

    password: yup
        .string()
        .required('Password is required'),
}).required();

const LoginScreen = () => {
    const dispatch = useDispatch();
    const [isSubmitting, setIsSubmitting] = useState(false);

    const { control, handleSubmit } = useForm({
        resolver: yupResolver(loginSchema),
        reValidateMode: 'onChange',
        defaultValues: {
            email: '',
            password: '',
        },
    });

    const handleLogin = async (formData) => {
        try {
            setIsSubmitting(true);

            const session = await api.login({
                email: formData.email.trim(),
                password: formData.password,
                deviceName: `Property Hero ${Platform.OS}`,
            });

            dispatch(setSession(session));

            showMessage({
                message:
                    session.message || 'Login successful.',
                type: 'success',
            });
        } catch (error) {
            let message =
                error.message ||
                'Unable to log in. Please try again.';

            switch (error.code) {
                case 'EMAIL_NOT_VERIFIED':
                    message =
                        'Please verify your email address before logging in.';
                    break;

                case 'ACCOUNT_INACTIVE':
                    message =
                        'Your account is not active. Please contact support.';
                    break;

                case 'MOBILE_ACCESS_NOT_ALLOWED':
                    message =
                        'Your account is not permitted to use the mobile application.';
                    break;

                case 'MOBILE_PROFILE_NOT_CONFIGURED':
                    message =
                        'Mobile access has not been configured for your account.';
                    break;

                case 'NETWORK_ERROR':
                    message =
                        'Unable to connect to the server. Check your internet connection and API address.';
                    break;

                default:
                    break;
            }

            showMessage({
                message,
                type: 'danger',
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <AppSafeView style={styles.container}>
            <KeyboardAvoidingView
                behavior={IS_IOS ? 'padding' : 'height'}
                style={styles.keyboardView}
            >
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <Image source={IMAGES.appLogo} style={styles.logo} />

                    <AppText variant="bold" style={styles.title}>
                        Welcome back
                    </AppText>

                    <AppText style={styles.subtitle}>
                        Login with your Property Hero account.
                    </AppText>

                    <View style={styles.inputBox}>
                        <AppTextInputController
                            control={control}
                            name="email"
                            placeholder="Email"
                            keyboardType="email-address"
                            autoCapitalize="none"
                            autoCorrect={false}
                            editable={!isSubmitting}
                        />
                    </View>

                    <View style={styles.inputBox}>
                        <AppTextInputController
                            control={control}
                            name="password"
                            placeholder="Password"
                            secureTextEntry
                            autoCapitalize="none"
                            autoCorrect={false}
                            editable={!isSubmitting}
                        />
                    </View>

                    <AppButton
                        title={isSubmitting ? 'Logging in...' : 'Login'}
                        disabled={isSubmitting}
                        loading={isSubmitting}
                        onPress={handleSubmit(handleLogin)}
                    />
                </ScrollView>
            </KeyboardAvoidingView>
        </AppSafeView>
    );
};

export default LoginScreen;

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: sharedPaddingHorizontal,
    },
    keyboardView: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
        alignItems: 'center',
        paddingTop: vs(20),
    },
    logo: {
        height: s(150),
        width: s(150),
        marginBottom: vs(20),
    },
    title: {
        fontSize: s(24),
        color: AppColors.second,
        marginBottom: vs(6),
    },
    subtitle: {
        color: AppColors.medGray,
        fontSize: s(14),
        marginBottom: vs(24),
    },
    inputBox: {
        width: '100%',
    },
});