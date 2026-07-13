import {
    logout,
    setSession,
} from '../store/reducers/authSlice';

import {
    AUTH_SESSION_KEY,
} from '../constants/storage-keys';

import {
    setApiToken,
} from '../api/client';

import {
    secureStorage,
} from '../utils/secureStorage';

const authPersistence =
    () => (next) => async (action) => {
        const result = next(action);

        if (setSession.match(action)) {
            const session = action.payload || null;

            setApiToken(session?.token || null);

            if (session?.token) {
                await secureStorage.setItem(
                    AUTH_SESSION_KEY,
                    JSON.stringify(session)
                );
            } else {
                await secureStorage.removeItem(
                    AUTH_SESSION_KEY
                );
            }
        }

        if (logout.match(action)) {
            setApiToken(null);

            await secureStorage.removeItem(
                AUTH_SESSION_KEY
            );
        }

        return result;
    };

export default authPersistence;