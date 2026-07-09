import { configureStore } from '@reduxjs/toolkit';
import authSlice from './reducers/authSlice';
import authPersistence from '../middleware/authPersistence';

export const store = configureStore({
    reducer: {
        authSlice,
    },
    middleware: (getDefault) => getDefault().concat(authPersistence),
});