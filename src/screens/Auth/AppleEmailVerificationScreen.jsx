import React, { useState } from 'react';
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    TextInput,
    View,
} from 'react-native';
import { getAuth, getIdToken, signOut } from '@react-native-firebase/auth';
import { useDispatch } from 'react-redux';
import { showMessage } from 'react-native-flash-message';
import { s, vs } from 'react-native-size-matters';

import AppSafeView from '../../components/views/AppSafeView';
import AppButton from '../../components/buttons/AppButton';
import AppText from '../../components/texts/AppText';
import { authApi } from '../../api';
import { setSession } from '../../store/reducers/authSlice';
import { AppColors } from '../../styles/colors';

/**
 * No email or Firebase token is trusted from navigation parameters.
 * The current Firebase user is read directly, and Laravel re-verifies the
 * freshly obtained signed Firebase ID token on every request.
 */
export default function AppleEmailVerificationScreen({ navigation, route }) {
    const canContinuePrivately = route?.params?.canContinuePrivately === true;
    const dispatch = useDispatch();
    const [email, setEmail] = useState('');
    const [code, setCode] = useState('');
    const [consent, setConsent] = useState(false);
    const [phase, setPhase] = useState('email');
    const [working, setWorking] = useState(false);

    const alertError = (error) => showMessage({
        message: error?.message || 'Unable to verify your email. Try again.',
        type: 'danger',
    });

    const appleToken = async () => {
        const firebaseUser = getAuth().currentUser;
        if (!firebaseUser) {
            throw new Error('Your Apple session has expired. Please sign in with Apple again.');
        }
        return getIdToken(firebaseUser, true);
    };

    const sendCode = async () => {
        if (working) return;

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

        setWorking(true);
        try {
            const idToken = await appleToken();
            const response = await authApi.requestAppleEmailCode({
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
            setWorking(false);
        }
    };

    const verifyCode = async () => {
        if (working) return;
        if (!/^\d{6}$/.test(code)) {
            showMessage({ message: 'Enter the six-digit code sent to your email.', type: 'danger' });
            return;
        }

        setWorking(true);
        try {
            const idToken = await appleToken();
            const session = await authApi.verifyAppleEmailCode({
                idToken,
                code,
                deviceName: `Property Hero ${Platform.OS}`,
            });

            // The main stack now automatically opens the dashboard that
            // corresponds to the verified Laravel user's existing role.
            dispatch(setSession(session));
            showMessage({ message: 'Your Apple account is now connected.', type: 'success' });
        } catch (error) {
            alertError(error);
        } finally {
            setWorking(false);
        }
    };

    const continuePrivately = async () => {
        if (working) return;
        setWorking(true);
        try {
            const idToken = await appleToken();
            const session = await authApi.applePrivateLogin({
                idToken,
                deviceName: `Property Hero ${Platform.OS}`,
            });
            dispatch(setSession(session));
            showMessage({ message: 'Signed in using your Apple private email.', type: 'success' });
        } catch (error) {
            alertError(error);
        } finally {
            setWorking(false);
        }
    };

    const goBackToLogin = async () => {
        if (working) return;
        try {
            await signOut(getAuth());
        } catch {
            // Signing out the local Firebase session is best-effort only.
        }
        navigation.goBack();
    };

    return (
        <AppSafeView style={styles.container}>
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
                            <TextInput
                                accessibilityLabel="Your Property Hero email"
                                style={styles.input}
                                value={email}
                                onChangeText={setEmail}
                                placeholder="you@example.com"
                                placeholderTextColor="#8190a2"
                                keyboardType="email-address"
                                autoCapitalize="none"
                                autoCorrect={false}
                                editable={!working}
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
                                    I agree to link
                                </AppText>
                            </Pressable>

                            <AppButton
                                title="Send verification code"
                                onPress={sendCode}
                                loading={working}
                                disabled={working || !consent}
                            />
                            {canContinuePrivately && (
                                <View style={styles.privateOption}>
                                    <AppText style={styles.privateExplanation}>
                                        Prefer not to share your email? You can continue with Apple's
                                        private relay address. This may open a separate customer
                                        account instead of your existing provider or customer profile.
                                    </AppText>
                                    <AppButton
                                        title="Continue with private email"
                                        onPress={continuePrivately}
                                        outline
                                        loading={working}
                                        disabled={working}
                                    />
                                </View>
                            )}
                        </>
                    ) : (
                        <>
                            <AppText style={styles.description}>
                                Enter the six-digit code we sent to {email}.
                                The code expires after 10 minutes.
                            </AppText>
                            <AppText style={styles.label}>Verification code</AppText>
                            <TextInput
                                accessibilityLabel="Six-digit verification code"
                                style={[styles.input, styles.codeInput]}
                                value={code}
                                onChangeText={(value) => setCode(value.replace(/[^0-9]/g, ''))}
                                placeholder="000000"
                                placeholderTextColor="#8190a2"
                                keyboardType="number-pad"
                                maxLength={6}
                                editable={!working}
                            />
                            <AppButton
                                title="Verify and continue"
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
        </AppSafeView>
    );
}

const styles = StyleSheet.create({
    flex: { flex: 1 },
    container: { flex: 1, backgroundColor: '#fff' },
    content: { flexGrow: 1, paddingHorizontal: s(15), paddingTop: vs(20), paddingBottom: vs(25) },
    heading: { fontSize: s(23), color: '#172a3a', marginBottom: vs(13) },
    description: { color: '#40546a', fontSize: s(14), lineHeight: s(23), marginBottom: vs(25) },
    label: { color: '#172a3a', fontSize: s(14), fontWeight: '600', marginBottom: vs(7) },
    input: { borderWidth: 1, borderColor: '#b8c5d0', borderRadius: s(10), paddingHorizontal: s(15), height: vs(50), fontSize: s(16), color: '#172a3a', marginBottom: vs(13) },
    codeInput: { letterSpacing: 6, textAlign: 'center', fontSize: s(23) },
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