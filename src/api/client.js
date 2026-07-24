import {fetch} from 'expo/fetch';

const API_BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL || 'http://10.0.2.2:8080/api/v1').replace(/\/$/, '');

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
        if (
            Array.isArray(messages) &&
            messages.length > 0
        ) {
            return messages[0];
        }

        if (typeof messages === 'string') {
            return messages;
        }
    }

    return null;
};

export const request = async (
    path,
    options = {}
) => {
    const {
        isMultipart = false,
        headers: customHeaders = {},
        ...fetchOptions
    } = options;

    const headers = {
        Accept: 'application/json',

        ...(!isMultipart
            ? {
                'Content-Type':
                    'application/json',
            }
            : {}),

        ...customHeaders,
    };

    if (authToken) {
        headers.Authorization =
            `Bearer ${authToken}`;
    }

    const url =
        `${API_BASE_URL}${path}`;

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

            error.code =
                'REQUEST_ABORTED';

            error.cause = cause;

            throw error;
        }

        const error = new Error(
            cause?.message ||
            'Unable to connect to the server.'
        );

        error.code =
            'NETWORK_ERROR';

        error.cause = cause;

        throw error;
    }

    const responseText =
        await response.text();

    let data = null;

    if (responseText) {
        try {
            data =
                JSON.parse(responseText);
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

        error.status =
            response.status;

        error.code =
            data?.code ||
            (
                response.status === 422
                    ? 'VALIDATION_ERROR'
                    : 'REQUEST_ERROR'
            );

        error.errors =
            data?.errors || null;

        error.data = data;

        throw error;
    }

    return data;
};