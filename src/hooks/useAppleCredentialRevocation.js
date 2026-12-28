import { useEffect } from 'react';

import {
    AppState,
    Platform,
} from 'react-native';

import {
    useDispatch,
    useSelector,
    useStore,
} from 'react-redux';

import {
    logout,
    selectToken,
    selectAppleUserId,
    selectAuthLoading,
} from '../store/reducers/authSlice';

export const useAppleCredentialRevocation = () => {
    const dispatch = useDispatch();
    const store = useStore();

    const token = useSelector(selectToken);

    const appleUserId =
        useSelector(selectAppleUserId);

    const isLoading =
        useSelector(selectAuthLoading);

    useEffect(() => {
        if (
            Platform.OS !== 'ios'
            || !token
            || !appleUserId
            || isLoading
        ) {
            return;
        }

        const AppleAuthentication =
            require('expo-apple-authentication');

        let disposed = false;
        let checking = false;

        const checkCredential = async () => {
            if (disposed || checking) {
                return;
            }

            checking = true;

            try {
                const state =
                    await AppleAuthentication
                        .getCredentialStateAsync(
                            appleUserId
                        );

                if (disposed) {
                    return;
                }

                const current =
                    store.getState().authSlice;

                // Do not log out a different or newer session.
                if (
                    current.token !== token
                    || current.appleUserId !== appleUserId
                ) {
                    return;
                }

                const credentialState =
                    AppleAuthentication
                        .AppleAuthenticationCredentialState;

                if (
                    state === credentialState.REVOKED
                    || state === credentialState.NOT_FOUND
                ) {
                    await dispatch(logout({
                        revokeRemote: true,
                    }));
                }
            } catch {
                // A temporary Apple service error does not
                // prove that authorization was revoked.
                console.warn(
                    'Apple credential state unavailable.'
                );
            } finally {
                checking = false;
            }
        };

        const revokeSubscription =
            AppleAuthentication.addRevokeListener(() => {
                void checkCredential();
            });

        const appStateSubscription =
            AppState.addEventListener(
                'change',
                nextState => {
                    if (nextState === 'active') {
                        void checkCredential();
                    }
                }
            );

        void checkCredential();

        return () => {
            disposed = true;

            revokeSubscription.remove();

            appStateSubscription.remove();
        };
    }, [
        dispatch,
        store,
        token,
        appleUserId,
        isLoading,
    ]);
};