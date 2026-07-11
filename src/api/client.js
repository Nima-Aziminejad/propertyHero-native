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

const getFileExtension = (uri) => {
    const cleanUri = uri.split('?')[0];
    const parts = cleanUri.split('.');
    return parts.length > 1 ? parts.pop().toLowerCase() : 'jpg';
};

const getMimeType = (extension) => {
    switch (extension) {
        case 'png':
            return 'image/png';
        case 'webp':
            return 'image/webp';
        case 'heic':
            return 'image/heic';
        case 'heif':
            return 'image/heif';
        case 'jpg':
        case 'jpeg':
        default:
            return 'image/jpeg';
    }
};

const request = async (path, options = {}) => {
    const isFormData = options.body instanceof FormData;

    const headers = {
        Accept: 'application/json',
        ...(isFormData ? {} : {'Content-Type': 'application/json'}),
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
            data?.errors?.image?.[0] ||
            data?.errors?.media?.[0] ||
            `Request failed with status ${response.status}`;

        const error = new Error(message);
        error.status = response.status;
        error.data = data;

        throw error;
    }

    return data;
};

export const api = {
    login: async ({email, password,device_name}) => {
        const data = await request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({
                email,
                password,
                device_name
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

    uploadJobMedia: async (jobId, image) => {
        if (!jobId) {
            throw new Error('Job ID is required.');
        }

        if (!image?.uri) {
            throw new Error('Image file is required.');
        }

        const extension = getFileExtension(image.uri);
        const mimeType = image.mimeType || getMimeType(extension);

        const formData = new FormData();

        formData.append('image', {
            uri: image.uri,
            name: `job-${jobId}-${Date.now()}.${extension}`,
            type: mimeType,
        });

        return request(`/provider/jobs/${jobId}/media`, {
            method: 'POST',
            body: formData,
        });
    },
};