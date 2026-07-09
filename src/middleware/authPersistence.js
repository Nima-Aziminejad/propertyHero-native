import AsyncStorage from '@react-native-async-storage/async-storage';
import { setToken, setUser, logout } from '../store/reducers/authSlice';
import { AUTH_TOKEN_KEY, AUTH_USER_KEY } from '../constants/storage-keys';
import { setApiToken } from '../api/client';
import { secureStorage } from '../utils/secureStorage';

const authPersistence = (store) => (next) => async (action) => {
    const result = next(action);

    if (setToken.match(action)) {
        setApiToken(action.payload);

        if (action.payload) {
            await secureStorage.setItem(AUTH_TOKEN_KEY, JSON.stringify(action.payload));
        } else {
            await secureStorage.removeItem(AUTH_TOKEN_KEY);
        }
    }

    if (setUser.match(action)) {
        if (action.payload) {
            await AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(action.payload));
        } else {
            await AsyncStorage.removeItem(AUTH_USER_KEY);
        }
    }

    if (logout.match(action)) {
        setApiToken(null);
        await secureStorage.removeItem(AUTH_TOKEN_KEY);
        await AsyncStorage.removeItem(AUTH_USER_KEY);
    }

    return result;
};

export default authPersistence;