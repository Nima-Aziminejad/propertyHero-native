import {authApi} from '../api';
import {logout, setSession} from '../store/reducers/authSlice';

// Single flight per session. Never let a response from an old login or
// an in-flight request overwrite a locally updated profile.
let pending;
export const refreshAuth = () => (dispatch, getState) => {
    const snapshot = getState().authSlice;
    if (!snapshot.token) return Promise.resolve(false);
    if (pending?.token === snapshot.token) return pending.promise;
    const token = snapshot.token;
    const entry = {token};
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    entry.promise = (async () => {
        try {
            const result = await authApi.me({signal: controller.signal});
            const current = getState().authSlice;
            if (current.token !== token || current.user !== snapshot.user) return false;
            const previousRoles = [...(snapshot.user?.roles || [])].sort();
            const nextRoles = [...(result.user?.roles || [])].sort();
            if (!result.user || result.user.id !== snapshot.user?.id ||
                JSON.stringify(previousRoles) !== JSON.stringify(nextRoles)) {
                await dispatch(logout());
                return false;
            }
            if (JSON.stringify(current.user) !== JSON.stringify(result.user) ||
                JSON.stringify(current.abilities) !== JSON.stringify(result.abilities)) {
                await dispatch(setSession({...current, user: result.user, abilities: result.abilities}));
            }
            return true;
        } catch (error) {
            if (getState().authSlice.token === token &&
                (error.status === 401 || ['ACCOUNT_INACTIVE','EMAIL_NOT_VERIFIED','MOBILE_ACCESS_NOT_ALLOWED','MOBILE_ROLE_CHANGED'].includes(error.code))) {
                await dispatch(logout());
            }
            // Network errors are transient; retain the cached session.
            return false;
        } finally {
            clearTimeout(timeout);
            if (pending === entry) pending = undefined;
        }
    })();
    pending = entry;
    return entry.promise;
};
