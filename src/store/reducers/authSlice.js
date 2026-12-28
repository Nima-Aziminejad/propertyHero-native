import {createSlice} from '@reduxjs/toolkit';

const initialState = {
    token: null,
    tokenType: 'Bearer',
    expiresAt: null,
    abilities: [],
    user: null,
    isLoading: true,
    appleUserId: null,
};


const authSlice = createSlice({
    name: 'auth',
    initialState,
    reducers: {
        setSession: (state, action) => {
            const session = action.payload || {};

            state.token = session.token || null;
            state.appleUserId = session.appleUserId || null;
            state.tokenType =
                session.tokenType || 'Bearer';
            state.expiresAt =
                session.expiresAt || null;
            state.abilities = Array.isArray(
                session.abilities
            )
                ? session.abilities
                : [];
            state.user = session.user || null;
        },

        setToken: (state, action) => {
            state.token = action.payload;
        },

        setUser: (state, action) => {
            state.user = action.payload;
        },

        setAbilities: (state, action) => {
            state.abilities = Array.isArray(
                action.payload
            )
                ? action.payload
                : [];
        },

        logout: (state) => {
            state.token = null;
            state.tokenType = 'Bearer';
            state.expiresAt = null;
            state.abilities = [];
            state.user = null;
            state.appleUserId = null;
            state.isLoading = true;
        },

        setLoading: (state, action) => {
            state.isLoading = action.payload;
        },
    },
});

export const {
    setSession,
    setToken,
    setUser,
    setAbilities,
    logout,
    setLoading,
} = authSlice.actions;

export const selectToken = (state) =>
    state.authSlice.token;
export const selectAppleUserId = (state) =>
    state.authSlice.appleUserId;

export const selectTokenType = (state) =>
    state.authSlice.tokenType;

export const selectTokenExpiresAt = (state) =>
    state.authSlice.expiresAt;

export const selectAbilities = (state) =>
    state.authSlice.abilities;

export const selectAuthUser = (state) =>
    state.authSlice.user;

export const selectAuthLoading = (state) =>
    state.authSlice.isLoading;

export const selectHasAbility =
    (ability) => (state) =>
        state.authSlice.abilities.includes(ability);

export default authSlice.reducer;