import AsyncStorage from '@react-native-async-storage/async-storage';
import { setToken, setUser, setLoading } from '../store/reducers/authSlice';
import { AUTH_TOKEN_KEY, AUTH_USER_KEY } from '../constants/storage-keys';
import { setApiToken } from '../api/client';
import { secureStorage } from '../utils/secureStorage';

export const loadStoredAuth = () => async (dispatch) => {
    try {
        const storedToken = await secureStorage.getItem(AUTH_TOKEN_KEY);
        const storedUser = await AsyncStorage.getItem(AUTH_USER_KEY);

        const token = storedToken ? JSON.parse(storedToken) : null;
        const user = storedUser ? JSON.parse(storedUser) : null;

        if (token) {
            setApiToken(token);
            dispatch(setToken(token));
        }

        if (user) {
            dispatch(setUser(user));
        }
    } finally {
        dispatch(setLoading(false));
    }
};