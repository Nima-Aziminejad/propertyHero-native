import {fetch} from 'expo/fetch';

const API_BASE_URL = (
    process.env.EXPO_PUBLIC_API_BASE_URL ||
    'http://10.0.2.2:8080/api/v1'
).replace(/\/$/, '');

let authToken = null;

// A review token is stored exactly as returned. Only the isolated reviewer
// API receives the underlying Sanctum token, never the live API.
export const REVIEW_TOKEN_PREFIX = 'phreview1:';
export const isReviewEmail = (email) => [
    'release-customer@example.invalid',
    'release-provider@example.invalid',
].includes(String(email || '').trim().toLowerCase());

const isReviewToken = (token) => typeof token === 'string' && token.startsWith(REVIEW_TOKEN_PREFIX);

const reviewBaseUrl = () => {
    if (!API_BASE_URL.endsWith('/api/v1')) {
        throw new Error('Review API base URL is not configured.');
    }
    return API_BASE_URL.slice(0, -'/api/v1'.length) + '/review-api/v1';
};

const publicAuthPath = (path) => path === '/auth/login' ||
    path === '/auth/firebase' ||
    path === '/auth/apple/authorization' ||
    path.startsWith('/auth/apple-email/');

const authorizationContext = (path, customHeaders = {}, reviewLogin = false) => {
    const publicAuth = publicAuthPath(path);
    const explicit = customHeaders.Authorization || customHeaders.authorization;
    const token = publicAuth ? null : (typeof explicit === 'string' && explicit.startsWith('Bearer ')
        ? explicit.slice(7) : authToken);
    const review = (path === '/auth/login' && reviewLogin) || isReviewToken(token);
    const bearer = isReviewToken(token) ? token.slice(REVIEW_TOKEN_PREFIX.length) : token;
    const headers = {...customHeaders};
    delete headers.Authorization;
    delete headers.authorization;
    if (bearer) headers.Authorization = 'Bearer ' + bearer;
    return {baseUrl: review ? reviewBaseUrl() : API_BASE_URL, headers};
};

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
        reviewLogin = false,
        ...fetchOptions
    } = options;

    const context = authorizationContext(path, customHeaders, reviewLogin);
    const headers = createHeaders({
        isMultipart,
        accept,
        customHeaders: context.headers,
    });

    const url = `${context.baseUrl}${path}`;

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
export const authorizedImageSource = (path) => {
    const context = authorizationContext(path);
    return {uri: `${context.baseUrl}${path}`, headers: context.headers};
};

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