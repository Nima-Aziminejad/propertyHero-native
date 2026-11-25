import {logout, setSession, setUser, setAbilities, setToken} from '../store/reducers/authSlice';
import {AUTH_SESSION_KEY} from '../constants/storage-keys';
import {setApiToken} from '../api';
import {secureStorage} from '../utils/secureStorage';

// Serialize secure-store writes so an earlier refresh cannot resurrect a session
// after logout. Capture the complete state after each auth mutation.
const authPersistence = ({getState}) => {
    let writes = Promise.resolve();
    return next => action => {
        const result = next(action);
        if (![logout, setSession, setUser, setAbilities, setToken].some(a => a.match(action))) return result;
        const {token, tokenType, expiresAt, abilities, user} = getState().authSlice;
        setApiToken(token);
        const session = token ? JSON.stringify({token, tokenType, expiresAt, abilities, user}) : null;
        writes = writes.then(() => session
            ? secureStorage.setItem(AUTH_SESSION_KEY, session)
            : secureStorage.removeItem(AUTH_SESSION_KEY)
        ).catch(error => console.error('Failed to persist authentication session:', error));
        return writes.then(() => result);
    };
};
export default authPersistence;
