import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    token: null,
    user: null,
    isLoading: true,
};

const authSlice = createSlice({
    name: 'auth',
    initialState,
    reducers: {
        setToken: (state, action) => { state.token = action.payload; },
        clearToken: (state) => { state.token = null; },
        setUser: (state, action) => { state.user = action.payload; },
        clearUser: (state) => { state.user = null;},
        logout: (state) => {
            state.token = null;
            state.user = null;
        },
        setLoading: (state, action) => { state.isLoading = action.payload; },
    },
});

export const { setToken, clearToken, setUser, clearUser, logout, setLoading } = authSlice.actions;
export const selectToken = (state) => state.authSlice.token;
export const selectAuthUser = (state) => state.authSlice.user;
export const selectAuthLoading = (state) => state.authSlice.isLoading;

export default authSlice.reducer;
