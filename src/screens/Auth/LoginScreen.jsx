
import React, { useState } from 'react';

import {
    Image,
    StyleSheet,
    View,
    KeyboardAvoidingView,
    ScrollView,
    Platform,
    TouchableOpacity,
} from 'react-native';

import { s, vs } from 'react-native-size-matters';
import { useDispatch } from 'react-redux';
import { showMessage } from 'react-native-flash-message';

import * as yup from 'yup';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';

import AppTextInputController
    from '../../components/inputs/AppTextInputController';

import AppSafeView
    from '../../components/views/AppSafeView';

import AppText
    from '../../components/texts/AppText';

import AppButton
    from '../../components/buttons/AppButton';

import GoogleSignInButton from './GoogleSignInButton';
import AppleSignInButton from './AppleSignInButton';

import {
    signInWithGoogleFirebase,
    signInWithAppleFirebase,
    isSocialSignInCancelled,
} from '../../services/firebaseSocialSignIn';

import {
    sharedPaddingHorizontal,
} from '../../styles/sharedStyles';

import { AppColors } from '../../styles/colors';
import { IMAGES } from '../../constants/image-paths';
import { IS_IOS } from '../../constants/constants';

import { setSession } from '../../store/reducers/authSlice';
import { authApi } from '../../api';
import {openPrivacyPolicy, openAccountDeletionPage,} from '../../services/publicWebsiteLinks';

/*
|--------------------------------------------------------------------------
| Validation
|--------------------------------------------------------------------------
*/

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

/*
|--------------------------------------------------------------------------
| Login Screen
|--------------------------------------------------------------------------
*/

const LoginScreen = ({ navigation }) => {
    const dispatch = useDispatch();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSocialSubmitting, setIsSocialSubmitting] = useState(null);
    const { control, handleSubmit } = useForm({
        resolver: yupResolver(loginSchema),
        reValidateMode: 'onChange',
        defaultValues: {
            email: '',
            password: '',
        },
    });

    const isBusy = isSubmitting || Boolean(isSocialSubmitting);
    const appleSignInEnabled = process.env.EXPO_PUBLIC_APPLE_SIGN_IN_ENABLED === 'true';

    const getLoginErrorMessage = (error) => {
        switch (error?.code) {
            case 'EMAIL_NOT_VERIFIED':
                return 'Please verify your email address before logging in.';

            case 'ACCOUNT_INACTIVE':
                return 'Your account is not active. Please contact support.';

            case 'MOBILE_ACCESS_NOT_ALLOWED':
                return 'Your account is not permitted to use the mobile application.';

            case 'MOBILE_PROFILE_NOT_CONFIGURED':
                return 'Mobile access has not been configured for your account.';

            case 'NETWORK_ERROR':
                return 'Unable to connect to the server. Check your internet connection and API address.';

            default:
                return (
                    error?.message ||
                    'Unable to log in. Please try again.'
                );
        }
    };

    const handleError = (error) => {
        showMessage({
            message: getLoginErrorMessage(error),
            type: 'danger',
        });
    };

    /*
    |--------------------------------------------------------------------------
    | Save Laravel Session
    |--------------------------------------------------------------------------
    */

    const saveSession = (session) => {
        dispatch(setSession(session));

        showMessage({
            message: session.message || 'Login successful.',
            type: 'success',
        });
    };

    /*
    |--------------------------------------------------------------------------
    | Email / Password Login
    |--------------------------------------------------------------------------
    */

    const handleLogin = async (formData) => {
        if (isBusy) return;

        setIsSubmitting(true);

        try {
            const session = await authApi.login({
                email: formData.email.trim(),
                password: formData.password,
                deviceName: `Property Hero ${Platform.OS}`,
            });

            saveSession(session);
        } catch (error) {
            handleError(error);
        } finally {
            setIsSubmitting(false);
        }
    };

    /*
    |--------------------------------------------------------------------------
    | Complete Firebase Login With Laravel
    |--------------------------------------------------------------------------
    */

    const completeFirebaseLogin = async (idToken) => {
        if (!idToken) {
            throw new Error(
                'Firebase authentication token is missing.'
            );
        }

        const session = await authApi.firebaseLogin({
            idToken,
            deviceName: `Property Hero ${Platform.OS}`,
        });

        if (session.requiresEmailVerification) {
            navigation.navigate('AppleEmailVerification', {
                canContinuePrivately: session.canContinuePrivately,
            });
            return;
        }

        saveSession(session);
    };

    /*
    |--------------------------------------------------------------------------
    | Google / Apple Login
    |--------------------------------------------------------------------------
    */

    const handleSocialLogin = async (provider) => {
        if (isBusy) return;

        setIsSocialSubmitting(provider);

        try {
            let firebaseIdToken = null;

            switch (provider) {
                case 'google':
                    firebaseIdToken =
                        await signInWithGoogleFirebase();
                    break;

                case 'apple':
                    firebaseIdToken =
                        await signInWithAppleFirebase();
                    break;

                default:
                    throw new Error(
                        'Unsupported authentication provider.'
                    );
            }

            // User cancelled Google account selection.
            if (!firebaseIdToken) {
                return;
            }

            await completeFirebaseLogin(firebaseIdToken);
        } catch (error) {
            if (!isSocialSignInCancelled(error)) {
                handleError(error);
            }
        } finally {
            setIsSocialSubmitting(null);
        }
    };

    /*
    |--------------------------------------------------------------------------
    | Render
    |--------------------------------------------------------------------------
    */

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
                    <Image
                        source={IMAGES.appLogo}
                        style={styles.logo}
                    />

                    <AppText
                        variant="bold"
                        style={styles.title}
                    >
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
                            editable={!isBusy}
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
                            editable={!isBusy}
                        />
                    </View>

                    <AppButton
                        title={
                            isSubmitting
                                ? 'Logging in...'
                                : 'Login'
                        }
                        disabled={isBusy}
                        loading={isSubmitting}
                        onPress={handleSubmit(handleLogin)}
                    />

                    <AppText style={styles.orSeparator}>
                        Or continue with
                    </AppText>

                    <GoogleSignInButton
                        loading={isSocialSubmitting === 'google'}
                        disabled={isBusy}
                        onPress={() =>
                            handleSocialLogin('google')
                        }
                    />

                    {appleSignInEnabled && (
                        <AppleSignInButton
                            loading={isSocialSubmitting === 'apple'}
                            disabled={isBusy}
                            onPress={() =>
                                handleSocialLogin('apple')
                            }
                        />
                    )}
                    <View style={styles.legalLinks}>
                        <TouchableOpacity
                            style={styles.legalLinkButton}
                            accessibilityRole="link"
                            onPress={openPrivacyPolicy}
                            activeOpacity={0.7}
                        >
                            <AppText style={styles.legalLinkText}>
                                Privacy Policy
                            </AppText>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.legalLinkButton}
                            accessibilityRole="link"
                            onPress={openAccountDeletionPage}
                            activeOpacity={0.7}
                        >
                            <AppText style={styles.legalLinkText}>
                                Account Deletion
                            </AppText>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </AppSafeView>
    );
};

export default LoginScreen;

/*
|--------------------------------------------------------------------------
| Styles
|--------------------------------------------------------------------------
*/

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

    orSeparator: {
        marginVertical: vs(18),
        color: AppColors.medGray,
    },
    legalLinks: {
        width: '100%',
        alignItems: 'center',
        marginTop: vs(10),
        paddingBottom: vs(10),
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: AppColors.border,
    },

    legalLinkButton: {
        minHeight: 30,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: s(7),
    },

    legalLinkText: {
        color: AppColors.second,
        fontSize: s(12),
        textDecorationLine: 'underline',
    },
});