const API_BASE_URL = (
    process.env.EXPO_PUBLIC_API_BASE_URL ||
    'http://10.0.2.2:8080/api/v1'
).replace(/\/$/, '');

let authToken = null;

const normalizeToken = (token) => {
    if (!token) {
        return null;
    }

    if (typeof token === 'string') {
        return token;
    }

    return (
        token.access_token ||
        token.token ||
        token.plainTextToken ||
        null
    );
};

export const setApiToken = (token) => {
    authToken = normalizeToken(token);
};

const getFirstValidationMessage = (errors) => {
    if (!errors || typeof errors !== 'object') {
        return null;
    }

    for (const messages of Object.values(errors)) {
        if (Array.isArray(messages) && messages.length > 0) {
            return messages[0];
        }

        if (typeof messages === 'string') {
            return messages;
        }
    }

    return null;
};

const request = async (path, options = {}) => {
    const isFormData = options.body instanceof FormData;

    const headers = {
        Accept: 'application/json',
        ...(isFormData
            ? {}
            : {
                'Content-Type': 'application/json',
            }),
        ...(options.headers || {}),
    };

    if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
    }

    let response;

    try {
        response = await fetch(`${API_BASE_URL}${path}`, {
            ...options,
            headers,
        });
    } catch (cause) {
        const error = new Error(
            'Unable to connect to the server. Check your API URL and network connection.'
        );

        error.code = 'NETWORK_ERROR';
        error.cause = cause;

        throw error;
    }

    const responseText = await response.text();

    let data = null;

    if (responseText) {
        try {
            data = JSON.parse(responseText);
        } catch {
            data = {
                message: responseText,
            };
        }
    }

    if (!response.ok) {
        const validationMessage = getFirstValidationMessage(
            data?.errors
        );

        const error = new Error(
            data?.message ||
            validationMessage ||
            data?.error ||
            `Request failed with status ${response.status}`
        );

        error.status = response.status;
        error.code =
            data?.code ||
            (response.status === 422
                ? 'VALIDATION_ERROR'
                : null);

        error.errors = data?.errors || null;
        error.data = data;

        throw error;
    }

    return data;
};

const normalizeLoginResponse = (data) => {
    return {
        token: normalizeToken(data?.access_token),
        tokenType: data?.token_type || 'Bearer',
        expiresAt: data?.expires_at || null,
        abilities: Array.isArray(data?.abilities)
            ? data.abilities
            : [],
        user: data?.user || null,
        message: data?.message || null,
    };
};

export const api = {
    login: async ({email, password, deviceName}) => {
        const data = await request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({
                email,
                password,
                device_name: deviceName,
            }),
        });

        const session = normalizeLoginResponse(data);

        if (!session.token) {
            throw new Error(
                'Login succeeded, but access_token was not returned.'
            );
        }

        if (!session.user) {
            throw new Error(
                'Login succeeded, but user was not returned.'
            );
        }

        setApiToken(session.token);

        return session;
    },

    me: async () => {
        const data = await request('/auth/me', {
            method: 'GET',
        });

        return {
            user: data?.user || null,
            abilities: Array.isArray(data?.abilities)
                ? data.abilities
                : [],
        };
    },

    logout: () => {
        return request('/auth/logout', {
            method: 'POST',
        });
    },

    logoutAll: () => {
        return request('/auth/logout-all', {
            method: 'POST',
        });
    },
};