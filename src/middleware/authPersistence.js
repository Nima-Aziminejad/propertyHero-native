import {
    logout,
    setSession,
    setUser,
    setAbilities,
    setToken,
    setLoading,
} from '../store/reducers/authSlice';

import {
    AUTH_SESSION_KEY,
    AUTH_TOKEN_KEY,
    AUTH_USER_KEY,
    EXPO_PUSH_TOKEN_KEY,
} from '../constants/storage-keys';

import { request, setApiToken } from '../api';
import { secureStorage } from '../utils/secureStorage';

import {
    getAuth,
    signOut,
} from '@react-native-firebase/auth';

import * as Notifications from 'expo-notifications';

const authenticatedRequest = async (
    path,
    options,
    token
) => {
    const controller = new AbortController();

    const timeout = setTimeout(
        () => controller.abort(),
        5000
    );

    try {
        return await request(path, {
            ...options,
            signal: controller.signal,
            headers: {
                Authorization: `Bearer ${token}`,
            },
        });
    } finally {
        clearTimeout(timeout);
    }
};

const revokeRemoteSession = async (
    token,
    pushToken
) => {
    if (!token) return;

    if (pushToken) {
        try {
            await authenticatedRequest(
                '/notifications/push-token',
                {
                    method: 'DELETE',
                    body: JSON.stringify({
                        expo_push_token: pushToken,
                    }),
                },
                token
            );
        } catch {
            console.warn(
                'Remote push-token deactivation unavailable.'
            );
        }
    }

    try {
        await authenticatedRequest(
            '/auth/logout',
            { method: 'POST' },
            token
        );
    } catch {
        console.warn(
            'Remote session logout unavailable.'
        );
    }
};

const cleanupFirebase = async () => {
    const auth = getAuth();

    if (auth.currentUser) {
        await signOut(auth);
    }
};

const authPersistence = ({ getState, dispatch }) => {
    let writes = Promise.resolve();

    return next => action => {
        const previousToken =
            getState().authSlice.token;

        const result = next(action);

        const isLogout = logout.match(action);

        if (
            ![
                logout,
                setSession,
                setUser,
                setAbilities,
                setToken,
            ].some(a => a.match(action))
        ) {
            return result;
        }

        const {
            token,
            tokenType,
            expiresAt,
            abilities,
            user,
            appleUserId,
        } = getState().authSlice;

        setApiToken(token);

        const session = token
            ? JSON.stringify({
                token,
                tokenType,
                expiresAt,
                abilities,
                user,
                appleUserId,
            })
            : null;

        writes = writes.then(async () => {
            if (isLogout) {
                let pushToken = null;

                try {
                    pushToken = await secureStorage.getItem(
                        EXPO_PUSH_TOKEN_KEY
                    );
                } catch {
                    // Continue local cleanup.
                }

                const cleanup = [
                    cleanupFirebase(),

                    Notifications
                        .dismissAllNotificationsAsync(),

                    ...[
                        AUTH_SESSION_KEY,
                        AUTH_TOKEN_KEY,
                        AUTH_USER_KEY,
                        EXPO_PUSH_TOKEN_KEY,
                    ].map(key => secureStorage.removeItem(key)),
                ];

                if (
                    action.payload?.revokeRemote === true
                    && previousToken
                ) {
                    cleanup.push(
                        revokeRemoteSession(
                            previousToken,
                            pushToken
                        )
                    );
                }

                const results =
                    await Promise.allSettled(cleanup);

                if (
                    results.some(
                        item => item.status === 'rejected'
                    )
                ) {
                    console.warn(
                        'Some session cleanup operations failed.'
                    );
                }

                return;
            }

            if (session) {
                await secureStorage.setItem(
                    AUTH_SESSION_KEY,
                    session
                );
            } else {
                await secureStorage.removeItem(
                    AUTH_SESSION_KEY
                );
            }
        }).catch(() => {
            console.error(
                'Failed to persist authentication session.'
            );
        });

        return writes.then(() => {
            if (
                isLogout
                && !getState().authSlice.token
            ) {
                dispatch(setLoading(false));
            }

            return result;
        });
    };
};

export default authPersistence;