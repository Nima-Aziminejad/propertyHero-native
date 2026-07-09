const API_BASE_URL =
    process.env.EXPO_PUBLIC_API_BASE_URL || 'http://10.0.2.2:8000/api';

let authToken = null;

const normalizeToken = (token) => {
    if (!token) return null;

    if (typeof token === 'string') {
        return token;
    }

    return token.access_token || token.token || token.plainTextToken || null;
};

export const setApiToken = (token) => {
    authToken = normalizeToken(token);
};

const normalizeUser = (payload) => {
    return payload?.user || payload?.data?.user || payload?.data || payload;
};

const normalizeLoginPayload = (payload) => {
    const token = normalizeToken(
        payload?.token ||
        payload?.access_token ||
        payload?.data?.token ||
        payload?.data?.access_token
    );

    const user = normalizeUser(payload);

    return {
        token,
        user,
    };
};

const request = async (path, options = {}) => {
    const headers = {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(options.headers || {}),
    };

    if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
    }

    const response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers,
    });

    let data = null;

    const text = await response.text();

    if (text) {
        try {
            data = JSON.parse(text);
        } catch {
            data = {
                message: text,
            };
        }
    }

    if (!response.ok) {
        const message =
            data?.message ||
            data?.error ||
            data?.errors?.email?.[0] ||
            data?.errors?.password?.[0] ||
            `Request failed with status ${response.status}`;

        const error = new Error(message);
        error.status = response.status;
        error.data = data;

        throw error;
    }

    return data;
};

export const api = {
    login: async ({ email, password }) => {
        const data = await request('/login', {
            method: 'POST',
            body: JSON.stringify({
                email,
                password,
            }),
        });

        const session = normalizeLoginPayload(data);

        if (!session.token) {
            throw new Error(
                'Login succeeded but no API token was returned. Please return token/access_token from Laravel.'
            );
        }

        if (!session.user) {
            throw new Error(
                'Login succeeded but no user object was returned. Please return user from Laravel.'
            );
        }

        setApiToken(session.token);

        return session;
    },

    me: () => {
        return request('/me');
    },

    logout: () => {
        return request('/logout', {
            method: 'POST',
        });
    },
};