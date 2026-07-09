import * as SecureStore from 'expo-secure-store';

export const secureStorage = {
    setItem: (key, value) => SecureStore.setItemAsync(key, value),
    getItem: (key) => SecureStore.getItemAsync(key),
    removeItem: (key) => SecureStore.deleteItemAsync(key),
};