import {refreshAuth} from './authRefresh';
import {
    logout,
    setLoading,
    setSession,
} from '../store/reducers/authSlice';

import {
    AUTH_SESSION_KEY,
} from '../constants/storage-keys';

import {
    setApiToken,
} from '../api';

import {
    secureStorage,
} from '../utils/secureStorage';

const isExpired = (expiresAt) => {
    if (!expiresAt) {
        return false;
    }

    const expirationTime =
        new Date(expiresAt).getTime();

    return (
        Number.isFinite(expirationTime) &&
        expirationTime <= Date.now()
    );
};

export const loadStoredAuth =
    () => async (dispatch) => {
        try {
            const storedSession =
                await secureStorage.getItem(
                    AUTH_SESSION_KEY
                );

            if (!storedSession) {
                return;
            }

            const session =
                JSON.parse(storedSession);

            if (
                !session?.token ||
                isExpired(session.expiresAt)
            ) {
                await dispatch(logout());
                return;
            }

            setApiToken(session.token);
            await dispatch(setSession(session));
            await dispatch(refreshAuth());
        } catch (error) {
            console.error(
                'Unable to restore auth session:',
                error
            );

            await dispatch(logout());
        } finally {
            dispatch(setLoading(false));
        }
    };