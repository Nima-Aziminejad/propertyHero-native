import {
    logout,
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

const authPersistence =
    () => (next) => async (action) => {
        const result = next(action);

        try {
            if (setSession.match(action)) {
                const session =
                    action.payload || null;

                const token =
                    session?.token || null;

                setApiToken(token);

                if (token) {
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
        } catch (error) {
            console.error(
                'Failed to persist authentication session:',
                error
            );
        }

        return result;
    };

export default authPersistence;