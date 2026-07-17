import {fetch} from 'expo/fetch';
import {File} from 'expo-file-system';
import { validateProviderLocation } from '../utils/location';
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
    const {
        isMultipart = false,
        headers: customHeaders = {},
        ...fetchOptions
    } = options;

    const headers = {
        Accept: 'application/json',

        ...(!isMultipart
            ? {
                'Content-Type': 'application/json',
            }
            : {}),

        ...customHeaders,
    };

    if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
    }

    const url = `${API_BASE_URL}${path}`;

    let response;

    try {
        response = await fetch(url, {
            ...fetchOptions,
            headers,
        });
    } catch (cause) {

        if (cause?.name === 'AbortError') {
            const error = new Error(
                'Request was cancelled.'
            );

            error.code = 'REQUEST_ABORTED';
            error.cause = cause;

            throw error;
        }

        const error = new Error(
            cause?.message ||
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
        const validationMessage =
            getFirstValidationMessage(
                data?.errors
            );

        const error = new Error(
            validationMessage ||
            data?.message ||
            data?.error ||
            `Request failed with status ${response.status}`
        );

        error.status = response.status;

        error.code =
            data?.code ||
            (
                response.status === 422
                    ? 'VALIDATION_ERROR'
                    : 'REQUEST_ERROR'
            );

        error.errors = data?.errors || null;
        error.data = data;

        throw error;
    }

    return data;
};

const normalizeLoginResponse = (data) => {
    return {
        token: normalizeToken(
            data?.access_token ||
            data?.token
        ),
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
    login: async ({email, password, deviceName,}) => {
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

    providerJobs: async ({year, month, signal = undefined,}) => {
        if (!Number.isInteger(Number(year))) {
            throw new Error('A valid year is required.');
        }

        if (
            !Number.isInteger(Number(month)) ||
            Number(month) < 1 ||
            Number(month) > 12
        ) {
            throw new Error(
                'A valid month between 1 and 12 is required.'
            );
        }

        const query = new URLSearchParams({
            year: String(year),
            month: String(month),
        });

        const data = await request(
            `/provider/jobs?${query.toString()}`,
            {
                method: 'GET',
                signal,
            }
        );
        const payload = data?.data ?? data;

        return {
            jobs: Array.isArray(payload?.jobs)
                ? payload.jobs
                : [],
            provider: payload?.provider ?? null,
            period: payload?.period ?? null,
        };
    },
    providerJob: async ({jobId, signal = undefined,}) => {
        if (!jobId) {
            throw new Error('A job ID is required.');
        }
        const data = await request(
            `/provider/jobs/${encodeURIComponent(jobId)}`,
            {
                method: 'GET',
                signal,
            }
        );
        return data?.data ?? data;
    },
    providerStartJob: async ({jobId, latitude, longitude, accuracy = null, signal = undefined,}) => {
        if (!jobId) {
            throw new Error('A job ID is required.');
        }

        validateProviderLocation({
            latitude,
            longitude,
            accuracy,
        });

        const data = await request(
            `/provider/jobs/${encodeURIComponent(jobId)}/start`,
            {
                method: 'POST',
                body: JSON.stringify({
                    latitude,
                    longitude,
                    accuracy,
                }),
                signal,
            }
        );

        return data?.data ?? data;
    },
    providerPauseJob: async ({jobId, signal = undefined,}) => {
        if (!jobId) {
            throw new Error('A job ID is required.');
        }

        const data = await request(
            `/provider/jobs/${encodeURIComponent(jobId)}/pause`,
            {
                method: 'POST',
                body: JSON.stringify({}),
                signal,
            }
        );

        return data?.data ?? data;
    },
    providerResumeJob: async ({jobId, latitude, longitude, accuracy, signal = undefined,}) => {
        if (!jobId) {
            throw new Error('A job ID is required.');
        }

        validateProviderLocation({
            latitude,
            longitude,
            accuracy,
        });

        const data = await request(
            `/provider/jobs/${encodeURIComponent(jobId)}/resume`,
            {
                method: 'POST',
                body: JSON.stringify({
                    latitude,
                    longitude,
                    accuracy,
                }),
                signal,
            }
        );

        return data?.data ?? data;
    },

    providerFinishJob: async ({jobId, latitude, longitude, accuracy, signal = undefined,}) => {
        if (!jobId) {
            throw new Error('A job ID is required.');
        }

        validateProviderLocation({
            latitude,
            longitude,
            accuracy,
        });

        const data = await request(
            `/provider/jobs/${encodeURIComponent(jobId)}/finish`,
            {
                method: 'POST',
                body: JSON.stringify({
                    latitude,
                    longitude,
                    accuracy,
                }),
                signal,
            }
        );

        return data?.data ?? data;
    },
    providerJobLocation: async ({jobId, latitude, longitude, accuracy, signal = undefined,}) => {
        if (!jobId) {
            throw new Error('A job ID is required.');
        }

        validateProviderLocation({
            latitude,
            longitude,
            accuracy,
        });

        return request(
            `/provider/jobs/${encodeURIComponent(jobId)}/location`,
            {
                method: 'POST',
                body: JSON.stringify({
                    latitude,
                    longitude,
                    accuracy,
                }),
                signal,
            }
        );
    },
    uploadJobMedia: async ({
                               jobId,
                               image,
                               mediaType = 'job',
                               signal = undefined,
                           }) => {
        if (!jobId) {
            throw new Error('A job ID is required.');
        }

        if (!image?.uri) {
            throw new Error('A valid image is required.');
        }

        const extension =
            image.fileName
                ?.split('.')
                .pop()
                ?.toLowerCase() ||
            image.uri
                .split('.')
                .pop()
                ?.split('?')[0]
                ?.toLowerCase() ||
            'jpg';

        const fileName =
            image.fileName ||
            `job-${jobId}-${Date.now()}.${extension}`;

        const imageFile = new File(image.uri);

        if (!imageFile.exists) {
            throw new Error(
                'The selected image file does not exist.'
            );
        }

        const formData = new FormData();

        formData.append(
            'image',
            imageFile,
            fileName
        );

        formData.append(
            'media_type',
            String(mediaType)
        );

        const data = await request(
            `/provider/jobs/${encodeURIComponent(jobId)}/media`,
            {
                method: 'POST',
                body: formData,
                signal,
                isMultipart: true,
            }
        );

        return data?.data ?? data;
    },
    logout: async () => {
        try {
            return await request('/auth/logout', {
                method: 'POST',
            });
        } finally {
            setApiToken(null);
        }
    },
    logoutAll: async () => {
        try {
            return await request('/auth/logout-all', {
                method: 'POST',
            });
        } finally {
            setApiToken(null);
        }
    },
};