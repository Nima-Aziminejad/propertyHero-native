import {fetch} from 'expo/fetch';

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

const createHeaders = ({
                           isMultipart = false,
                           accept = 'application/json',
                           customHeaders = {},
                       } = {}) => {
    const headers = {
        Accept: accept,

        ...(!isMultipart
            ? {
                'Content-Type': 'application/json',
            }
            : {}),

        ...customHeaders,
    };

    if (authToken) {
        headers.Authorization =
            `Bearer ${authToken}`;
    }

    return headers;
};

const executeFetch = async (
    path,
    options = {},
    accept = 'application/json'
) => {
    const {
        isMultipart = false,
        headers: customHeaders = {},
        ...fetchOptions
    } = options;

    const headers = createHeaders({
        isMultipart,
        accept,
        customHeaders,
    });

    const url =
        `${API_BASE_URL}${path}`;

    try {
        return await fetch(url, {
            ...fetchOptions,
            headers,
        });
    } catch (cause) {
        const cancellationMessage = String(cause?.message || '').toLowerCase();
        const wasCancelled =
            fetchOptions?.signal?.aborted ||
            cause?.name === 'AbortError' ||
            cause?.code === 'ERR_CANCELED' ||
            cause?.code === 'REQUEST_ABORTED' ||
            cancellationMessage.includes('request has been canceled') ||
            cancellationMessage.includes('request has been cancelled') ||
            cancellationMessage.includes('fetch request has been canceled') ||
            cancellationMessage.includes('fetch request has been cancelled');

        if (wasCancelled) {
            const error = new Error('Request was cancelled.');

            error.name = 'AbortError';
            error.code = 'REQUEST_ABORTED';
            error.cause = cause;

            throw error;
        }

        const error = new Error(
            cause?.message ||
            'Unable to connect to the server.'
        );

        error.code = 'NETWORK_ERROR';
        error.cause = cause;

        throw error;
    }
};

const parseErrorResponse = async (
    response
) => {
    let data = null;

    try {
        const responseText =
            await response.text();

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
    } catch {
        data = null;
    }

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

    error.errors =
        data?.errors || null;

    error.data = data;

    return error;
};

export const request = async (
    path,
    options = {}
) => {
    const response =
        await executeFetch(
            path,
            options,
            'application/json'
        );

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

// React Native Image supports headers for private, authenticated complaint photos.
export const authorizedImageSource = (path) => ({
    uri: `${API_BASE_URL}${path}`,
    headers: authToken ? {Authorization: `Bearer ${authToken}`} : {},
});

export const requestBinary = async (
    path,
    options = {}
) => {
    const response =
        await executeFetch(
            path,
            options,
            'application/pdf'
        );

    if (!response.ok) {
        throw await parseErrorResponse(
            response
        );
    }

    const contentType =
        response.headers
            .get('content-type')
            ?.toLowerCase() || '';

    if (
        !contentType.includes(
            'application/pdf'
        )
    ) {
        throw new Error(
            'The server did not return a valid PDF file.'
        );
    }

    return response.bytes();
};