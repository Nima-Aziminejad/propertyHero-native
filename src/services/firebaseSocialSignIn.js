
import { Platform } from 'react-native';

import {
    GoogleSignin,
    statusCodes,
} from '@react-native-google-signin/google-signin';

import {
    AppleAuthProvider,
    GoogleAuthProvider,
    getAuth,
    getIdToken,
    signInWithCredential,
    updateProfile,
} from '@react-native-firebase/auth';
import {authApi} from "../api";

/*
|--------------------------------------------------------------------------
| Google Authentication
|--------------------------------------------------------------------------
*/

let googleConfigured = false;

function configureGoogle() {
    if (googleConfigured) return;

    const webClientId =
        process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

    if (!webClientId) {
        throw new Error(
            'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID is not configured.'
        );
    }

    GoogleSignin.configure({ webClientId });
    googleConfigured = true;
}

export async function signInWithGoogleFirebase() {
    configureGoogle();

    await GoogleSignin.hasPlayServices({
        showPlayServicesUpdateDialog: true,
    });

    const response = await GoogleSignin.signIn();

    if (response?.type === 'cancelled') {
        return null;
    }

    const googleIdToken =
        response?.data?.idToken ??
        response?.idToken;

    if (!googleIdToken) {
        throw new Error(
            'Google did not return an ID token.'
        );
    }

    const credential =
        GoogleAuthProvider.credential(googleIdToken);

    const result = await signInWithCredential(
        getAuth(),
        credential
    );

    const firebaseIdToken = await getIdToken(
        result.user,
        true
    );

// Capture Apple authorization for future account deletion.
    if (response.authorizationCode) {
        try {
            await authApi.captureAppleAuthorization({
                idToken: firebaseIdToken,
                authorizationCode: response.authorizationCode,
            });
        } catch {
            // Preserve the existing login flow if capture fails.
            console.warn(
                'Apple authorization capture unavailable.'
            );
        }
    }

    return firebaseIdToken;
}

/*
|--------------------------------------------------------------------------
| Apple Authentication
|--------------------------------------------------------------------------
*/

export async function signInWithAppleFirebase() {
    if (Platform.OS !== 'ios') {
        throw new Error(
            'Apple Sign-In is available only on iOS.'
        );
    }

    // Load Apple-specific native modules only on iOS.
    const AppleAuthentication =
        require('expo-apple-authentication');

    const Crypto = require('expo-crypto');

    const available =
        await AppleAuthentication.isAvailableAsync();

    if (!available) {
        throw new Error(
            'Apple Sign-In is unavailable on this device.'
        );
    }

    // Generate a secure random nonce.
    const rawNonce = Crypto.randomUUID();

    // Apple receives the SHA-256 hash.
    const hashedNonce = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        rawNonce
    );

    const response =
        await AppleAuthentication.signInAsync({
            requestedScopes: [
                AppleAuthentication
                    .AppleAuthenticationScope.FULL_NAME,
                AppleAuthentication
                    .AppleAuthenticationScope.EMAIL,
            ],
            nonce: hashedNonce,
        });

    if (!response.identityToken) {
        throw new Error(
            'Apple did not return an identity token.'
        );
    }

    // Firebase receives the original nonce.
    const credential = AppleAuthProvider.credential(
        response.identityToken,
        rawNonce
    );

    const result = await signInWithCredential(
        getAuth(),
        credential
    );

    // Apple may provide the name only on first sign-in.
    const fullName = [
        response.fullName?.givenName,
        response.fullName?.familyName,
    ]
        .filter(Boolean)
        .join(' ')
        .trim();

    if (fullName && !result.user.displayName) {
        await updateProfile(result.user, {
            displayName: fullName,
        });
    }

    // Return Firebase ID token to Laravel.
    return getIdToken(result.user, true);
}

/*
|--------------------------------------------------------------------------
| Shared Helpers
|--------------------------------------------------------------------------
*/

export function isSocialSignInCancelled(error) {
    const code = String(error?.code || '');

    return [
        'ERR_REQUEST_CANCELED',
        'ERR_CANCELED',
        '12501',
        statusCodes.SIGN_IN_CANCELLED,
    ].includes(code);
}
