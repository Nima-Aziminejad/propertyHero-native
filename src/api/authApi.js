import {
    request,
    setApiToken,
    isReviewEmail,
    REVIEW_TOKEN_PREFIX,
} from './client';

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

const normalizeLoginResponse = (data) => {
    return {
        token: normalizeToken(
            data?.access_token ||
            data?.token
        ),

        tokenType:
            data?.token_type ||
            'Bearer',

        expiresAt:
            data?.expires_at ||
            null,
        appleUserId: data?.apple_user_id || null,

        abilities:
            Array.isArray(data?.abilities)
                ? data.abilities
                : [],

        user:
            data?.user ||
            null,

        message:
            data?.message ||
            null,
    };
};

export const authApi = {
    captureAppleAuthorization: async ({idToken, authorizationCode,}) => {
        const baseUrl = process.env.EXPO_PUBLIC_API_BASE_URL || '';
        if (!baseUrl.startsWith('https://')) {
            throw new Error('Apple authorization capture requires HTTPS.');
        }
        const controller = new AbortController();
        const timeout = setTimeout(
            () => controller.abort(),
            30000
        );
        try {
            const response = await request(
                '/auth/apple/authorization',
                {
                    method: 'POST',
                    signal: controller.signal,
                    body: JSON.stringify({
                        id_token: idToken,
                        authorization_code: authorizationCode,
                    }),
                }
            );

            if (response?.success !== true) {
                throw new Error(
                    'Apple authorization was not captured.'
                );
            }

            return response;
        } finally {
            clearTimeout(timeout);
        }
    },
    getAccountDeletion: () => request('/auth/account-deletion'),
    requestAccountDeletion: () => request('/auth/account-deletion', {
        method: 'POST', body: JSON.stringify({ confirmed: true }),
    }),
    requestLinkedAppleEmail: ({ idToken, email, consent }) => request('/auth/apple-account-link/request', {
        method: 'POST', body: JSON.stringify({ id_token: idToken, email, consent }),
    }),
    verifyLinkedAppleEmail: ({ idToken, code }) => request('/auth/apple-account-link/verify', {
        method: 'POST', body: JSON.stringify({ id_token: idToken, code }),
    }),

    firebaseLogin: async ({ idToken, deviceName }) => {
        const data = await request('/auth/firebase', {
            method: 'POST',
            body: JSON.stringify({
                id_token: idToken,
                device_name: deviceName,
            }),
        });
        // An Apple relay address requires a one-time real-email confirmation.
        // This is not a Laravel session yet; no access token is issued.
        if (data?.requires_email_verification === true &&
            data?.code === 'APPLE_EMAIL_VERIFICATION_REQUIRED') {
            return {
                requiresEmailVerification: true,
                canContinuePrivately: data.can_continue_privately === true,
                message: data.message,
            };
        }

        const session = normalizeLoginResponse(data);
        if (!session.token || !session.user) {
            throw new Error('Firebase login response did not include a valid mobile session.');
        }
        setApiToken(session.token);
        return session;
    },

    requestAppleEmailCode: async ({ idToken, email, consent }) => {
        return request('/auth/apple-email/request', {
            method: 'POST',
            body: JSON.stringify({
                id_token: idToken,
                email: email.trim().toLowerCase(),
                consent,
            }),
        });
    },

    applePrivateLogin: async ({ idToken, deviceName }) => {
        const data = await request('/auth/apple-email/private', {
            method: 'POST',
            body: JSON.stringify({
                id_token: idToken,
                device_name: deviceName,
            }),
        });
        const session = normalizeLoginResponse(data);
        if (!session.token || !session.user) {
            throw new Error('Private Apple sign-in did not return a valid session.');
        }
        setApiToken(session.token);
        return session;
    },

    verifyAppleEmailCode: async ({ idToken, code, deviceName }) => {
        const data = await request('/auth/apple-email/verify', {
            method: 'POST',
            body: JSON.stringify({
                id_token: idToken,
                code,
                device_name: deviceName,
            }),
        });
        const session = normalizeLoginResponse(data);
        if (!session.token || !session.user) {
            throw new Error('Apple email verification did not return a valid session.');
        }
        setApiToken(session.token);
        return session;
    },

    login: async ({
                      email,
                      password,
                      deviceName,
                  }) => {
        const data = await request(
            '/auth/login',
            {
                method: 'POST',
                reviewLogin: isReviewEmail(email),

                body: JSON.stringify({
                    email,
                    password,
                    device_name:
                    deviceName,
                }),
            }
        );

        const session =
            normalizeLoginResponse(data);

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

        if (isReviewEmail(email) !== session.token.startsWith(REVIEW_TOKEN_PREFIX)) {
            throw new Error('The login response came from the wrong environment.');
        }

        setApiToken(
            session.token
        );

        return session;
    },

    me: async ({signal} = {}) => {
        const data = await request(
            '/auth/me',
            {
                method: 'GET',
                signal,
                headers: {'Cache-Control': 'no-cache'},
            }
        );

        return {
            user:
                data?.user ||
                null,

            abilities:
                Array.isArray(
                    data?.abilities
                )
                    ? data.abilities
                    : [],
        };
    },

    logout: async () => {
        try {
            return await request(
                '/auth/logout',
                {
                    method: 'POST',
                }
            );
        } finally {
            setApiToken(null);
        }
    },

    logoutAll: async () => {
        try {
            return await request(
                '/auth/logout-all',
                {
                    method: 'POST',
                }
            );
        } finally {
            setApiToken(null);
        }
    },
};