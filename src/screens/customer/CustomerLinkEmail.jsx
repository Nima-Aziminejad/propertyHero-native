import React, { useState, useRef } from 'react';
import {
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    View,
} from 'react-native';
import { getAuth, getIdToken, signOut } from '@react-native-firebase/auth';
import { useDispatch } from 'react-redux';
import * as Notifications from 'expo-notifications';
import { showMessage } from 'react-native-flash-message';
import { s, vs } from 'react-native-size-matters';

import AppSafeView from '../../components/views/AppSafeView';
import AppButton from '../../components/buttons/AppButton';
import AppText from '../../components/texts/AppText';
import { authApi } from '../../api';
import { logout } from '../../store/reducers/authSlice';
import { signInWithAppleFirebase } from '../../services/firebaseSocialSignIn';
import { secureStorage } from '../../utils/secureStorage';
import { EXPO_PUSH_TOKEN_KEY, AUTH_SESSION_KEY, AUTH_TOKEN_KEY, AUTH_USER_KEY } from '../../constants/storage-keys';
import { setApiToken } from '../../api';
import { AppColors } from '../../styles/colors';
import {sharedPaddingHorizontal, sharedPaddingTop} from "../../styles/sharedStyles";
import AppTextInput from "../../components/inputs/AppTextInput";

export default function CustomerLinkEmail() {
    const dispatch = useDispatch();
    const [email, setEmail] = useState('');
    const [code, setCode] = useState('');
    const [consent, setConsent] = useState(false);
    const [phase, setPhase] = useState('email');
    const [working, setWorking] = useState(false);
    const appleAuthenticatedAt = useRef(0);
    const busy = useRef(false);

    const alertError = (error) => showMessage({
        message: error?.message || 'Unable to verify your email. Try again.',
        type: 'danger',
    });

    const appleToken = async () => {
        if (!getAuth().currentUser || Date.now() - appleAuthenticatedAt.current > 12 * 60 * 1000) {
            const token = await signInWithAppleFirebase();
            if (!token) throw new Error('Apple authentication was cancelled.');
            appleAuthenticatedAt.current = Date.now();
            return token;
        }
        return getIdToken(getAuth().currentUser, true);
    };

    const sendCode = async () => {
        if (busy.current) return;

        const normalizedEmail = email.trim().toLowerCase();
        const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail);
        const isAppleRelay = /@(privaterelay\.appleid\.com|private\.icloud\.com)$/i.test(normalizedEmail);

        if (!validEmail || isAppleRelay) {
            showMessage({ message: 'Enter a real email address you can access.', type: 'danger' });
            return;
        }
        if (!consent) {
            showMessage({ message: 'Please confirm that you agree to link these accounts.', type: 'danger' });
            return;
        }

        busy.current = true;
        setWorking(true);
        try {
            const idToken = await appleToken();
            const response = await authApi.requestLinkedAppleEmail({
                idToken,
                email: normalizedEmail,
                consent: true,
            });
            setEmail(normalizedEmail);
            setCode('');
            setPhase('code');
            showMessage({ message: response.message || 'Check your email for the code.', type: 'success' });
        } catch (error) {
            alertError(error);
        } finally {
            busy.current = false;
            setWorking(false);
        }
    };

    const verifyCode = async () => {
        if (busy.current) return;
        if (!/^\d{6}$/.test(code)) {
            showMessage({ message: 'Enter the six-digit code sent to your email.', type: 'danger' });
            return;
        }

        busy.current = true;
        setWorking(true);
        try {
            const idToken = await appleToken();
            const result = await authApi.verifyLinkedAppleEmail({ idToken, code });
            if (result?.requires_logout !== true) throw new Error('Unexpected linking response.');
            // The backend already revoked every old session and push association.
            setApiToken(null);
            await Promise.allSettled([
                signOut(getAuth()),
                Notifications.dismissAllNotificationsAsync(),
                ...[AUTH_SESSION_KEY, AUTH_TOKEN_KEY, AUTH_USER_KEY, EXPO_PUSH_TOKEN_KEY].map(key => secureStorage.removeItem(key)),
            ]);
            await dispatch(logout());
            showMessage({ message: 'Email linked successfully. Please sign in again.', type: 'success' });
        } catch (error) {
            alertError(error);
        } finally {
            busy.current = false;
            setWorking(false);
        }
    };

    return (
        <View style={styles.container}>
            <KeyboardAvoidingView
                style={styles.flex}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <ScrollView
                    contentContainerStyle={styles.content}
                    keyboardShouldPersistTaps="handled"
                >
                    <AppText variant="bold" style={styles.heading}>
                        {phase === 'email' ? 'Connect your Apple account' : 'Verify your email'}
                    </AppText>

                    {phase === 'email' ? (
                        <>
                            <AppText style={styles.description}>
                                You chose to hide your email address with Apple. To find your
                                existing Property Hero account and its correct dashboard,
                                enter the email address you use for Property Hero.
                            </AppText>
                            <AppText style={styles.label}>Your account email</AppText>
                            <AppTextInput
                                accessibilityLabel="Your Property Hero email"
                                value={email}
                                onChangeText={setEmail}
                                placeholder="you@example.com"
                                keyboardType="email-address"
                                autoCapitalize="none"
                                autoComplete="email"
                                editable={!working}
                                style={styles.input}
                            />

                            <Pressable
                                accessibilityRole="checkbox"
                                accessibilityState={{ checked: consent }}
                                onPress={() => setConsent(!consent)}
                                disabled={working}
                                style={styles.consentRow}
                            >
                                <View style={[styles.checkbox, consent && styles.checked]}>
                                    {consent && <AppText style={styles.checkmark}>✓</AppText>}
                                </View>
                                <AppText style={styles.consentText}>
                                    I agree to link my personal email to my Apple sign-in. If an account already exists, it will be retained as my primary account.
                                </AppText>
                            </Pressable>

                            <AppButton
                                title="Send verification code"
                                onPress={sendCode}
                                loading={working}
                                disabled={working || !consent}
                            />
                        </>
                    ) : (
                        <>
                            <AppText style={styles.description}>
                                Enter the six-digit code we sent to {email}.
                                The code expires after 10 minutes. After linking, you will need to sign in again.
                            </AppText>
                            <AppText style={styles.label}>Verification code</AppText>
                            <AppTextInput
                                accessibilityLabel="Six-digit verification code"
                                style={styles.codeInput}
                                value={code}
                                onChangeText={(value) => setCode(value.replace(/[^0-9]/g, ''))}
                                placeholder="000000"
                                keyboardType="number-pad"
                                maxLength={6}
                                textContentType="oneTimeCode"
                                autoComplete="one-time-code"
                                editable={!working}
                            />
                            <AppButton
                                title="Verify and link email"
                                onPress={verifyCode}
                                loading={working}
                                disabled={working}
                            />
                            <View style={styles.boxView}>
                                <View style={styles.buttonHalf}>
                                    <AppButton
                                        title="Resend code"
                                        onPress={sendCode}
                                        loading={working}
                                        disabled={working}
                                        style={styles.textButton}
                                    />
                                </View>

                                <View style={styles.buttonHalf}>
                                    <AppButton
                                        title="Different Email"
                                        onPress={() => {
                                            setPhase('email');
                                            setCode('');
                                        }}
                                        loading={working}
                                        disabled={working}
                                        style={styles.textButton}
                                    />
                                </View>
                            </View>

                        </>
                    )}
                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
}

const styles = StyleSheet.create({
    flex: {
        flex: 1,
        paddingHorizontal: sharedPaddingHorizontal,
        paddingTop: sharedPaddingTop,

    },
    container: { flex: 1, backgroundColor: '#fff' },
    content: {  paddingBottom: vs(25) },
    heading: { fontSize: s(21), color: '#172a3a', marginBottom: vs(13) },
    description: { color: '#40546a', fontSize: s(14), lineHeight: s(23), marginBottom: vs(25) },
    label: { color: '#172a3a', fontSize: s(14), fontWeight: '600', marginBottom: vs(7) },
    input: {
        borderRadius: s(10)
    },
    codeInput: {
        letterSpacing: 6,
        textAlign: 'center',
        fontSize: s(23),
        borderRadius: s(10)
    },
    consentRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: vs(15) },
    checkbox: { width: s(22), height: s(22), borderWidth: 1.5, borderColor: '#627b91', borderRadius: 5, alignItems: 'center', justifyContent: 'center', marginRight: s(12), marginTop: 1 },
    checked: { backgroundColor: AppColors.primary, borderColor: AppColors.primary },
    checkmark: { color: '#fff', fontSize: s(15), fontWeight: 'bold' },
    consentText: { flex: 1, color: '#40546a', lineHeight: s(21), fontSize: s(13) },
    boxView: {
        flexDirection: 'row',
        alignItems: 'stretch',
        gap: s(4),
        marginTop: vs(15),
    },

    buttonHalf: {
        flex: 1,
        minWidth: 0,
    },

    textButton: {
        backgroundColor: AppColors.second,
        borderColor: AppColors.second,
        borderRadius: s(4)
    },
    linkText: { color: AppColors.primary, fontSize: s(14), fontWeight: '600' },
    cancelButton: { alignItems: 'center', paddingVertical: vs(16), marginTop: vs(9) },
    cancelText: { color: '#657386', fontSize: s(14) },
    spinner: { marginTop: vs(8) },
    privateOption: { borderTopWidth: 1, borderColor: '#e0e6eb', paddingTop: vs(10), marginTop: vs(14) },
    privateExplanation: { fontSize: s(12), lineHeight: s(19), color: '#546b7e', marginBottom: vs(12) },
});