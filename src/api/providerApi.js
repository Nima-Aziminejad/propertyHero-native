import {File} from 'expo-file-system';

import {request,requestBinary} from './client';

import {
    validateProviderLocation,
} from '../utils/location';

const validateJobId = (jobId) => {
    if (!jobId) {
        throw new Error(
            'A job ID is required.'
        );
    }
};

const getJobPath = (jobId) => {
    validateJobId(jobId);

    return `/provider/jobs/${encodeURIComponent(
        jobId
    )}`;
};

export const providerApi = {
    jobs: async ({
                     year,
                     month,
                     signal = undefined,
                 }) => {
        if (
            !Number.isInteger(
                Number(year)
            )
        ) {
            throw new Error(
                'A valid year is required.'
            );
        }

        if (
            !Number.isInteger(
                Number(month)
            ) ||
            Number(month) < 1 ||
            Number(month) > 12
        ) {
            throw new Error(
                'A valid month between 1 and 12 is required.'
            );
        }

        const query =
            new URLSearchParams({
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

        const payload =
            data?.data ??
            data;

        return {
            jobs:
                Array.isArray(
                    payload?.jobs
                )
                    ? payload.jobs
                    : [],

            provider:
                payload?.provider ??
                null,

            period:
                payload?.period ??
                null,
        };
    },

    job: async ({
                    jobId,
                    signal = undefined,
                }) => {
        const data = await request(
            getJobPath(jobId),
            {
                method: 'GET',
                signal,
            }
        );

        return data?.data ?? data;
    },

    startJob: async ({
                         jobId,
                         latitude,
                         longitude,
                         accuracy = null,
                         signal = undefined,
                     }) => {
        validateProviderLocation({
            latitude,
            longitude,
            accuracy,
        });

        const data = await request(
            `${getJobPath(jobId)}/start`,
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

    pauseJob: async ({
                         jobId,
                         signal = undefined,
                     }) => {
        const data = await request(
            `${getJobPath(jobId)}/pause`,
            {
                method: 'POST',
                body: JSON.stringify({}),
                signal,
            }
        );

        return data?.data ?? data;
    },

    resumeJob: async ({
                          jobId,
                          latitude,
                          longitude,
                          accuracy,
                          signal = undefined,
                      }) => {
        validateProviderLocation({
            latitude,
            longitude,
            accuracy,
        });

        const data = await request(
            `${getJobPath(jobId)}/resume`,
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

    finishJob: async ({
                          jobId,
                          latitude,
                          longitude,
                          accuracy,
                          signal = undefined,
                      }) => {
        validateProviderLocation({
            latitude,
            longitude,
            accuracy,
        });

        const data = await request(
            `${getJobPath(jobId)}/finish`,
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

    sendJobLocation: async ({
                                jobId,
                                latitude,
                                longitude,
                                accuracy,
                                signal = undefined,
                            }) => {
        validateProviderLocation({
            latitude,
            longitude,
            accuracy,
        });

        return request(
            `${getJobPath(jobId)}/location`,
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
        validateJobId(jobId);

        if (!image?.uri) {
            throw new Error(
                'A valid image is required.'
            );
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

        const imageFile =
            new File(image.uri);

        if (!imageFile.exists) {
            throw new Error(
                'The selected image file does not exist.'
            );
        }

        const formData =
            new FormData();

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
            `${getJobPath(jobId)}/media`,
            {
                method: 'POST',
                body: formData,
                signal,
                isMultipart: true,
            }
        );

        return data?.data ?? data;
    },

    notifications: async ({signal = undefined,} = {}) => {
        const data = await request(
            '/provider/notifications/get',
            {
                method: 'GET',
                signal,
            }
        );

        return {
            groups: Array.isArray(data?.groups)
                ? data.groups
                : [],
        };
    },
    updateNotificationChannel: async ({preferenceId, channelId, enabled, signal = undefined})=>{
        if (!preferenceId) {
            throw new Error('Notification preference ID is required.');
        }
        const allowedChannels = ['email', 'sms', 'mobile',];
        if (!allowedChannels.includes(channelId)) {
            throw new Error('A valid notification channel is required.');
        }

        if (typeof enabled !== 'boolean') {
            throw new Error('The notification channel status must be a boolean.');
        }

        const data = await request(
            `/provider/notifications/${preferenceId}/channel`,
            {
                method: 'PATCH',
                body: JSON.stringify({
                    channel: channelId,
                    enabled,
                }),
                signal,
            }
        );

        return data?.preference ?? data;
    },
    getBookingInsight: async ({jobId, signal = undefined,}) => {
        validateJobId(jobId);

        const data = await request(
            `${getJobPath(jobId)}/booking-insight`,
            {
                method: 'GET',
                signal,
            }
        );

        return data?.data ?? data;
    },
    saveBookingInsight: async ({jobId, data, signal = undefined,}) => {
        const response = await request(
            `${getJobPath(jobId)}/booking-insight`,
            {
                method: 'PATCH',
                body: JSON.stringify(data),
                signal,
            }
        );

        return response?.data ?? response;
    },

    completeBookingInsight: async ({jobId, data, signal = undefined,}) => {
        const response = await request(
            `${getJobPath(jobId)}/booking-insight/complete`,
            {
                method: 'POST',
                body: JSON.stringify(data),
                signal,
            }
        );

        return response?.data ?? response;
    },

    billingOverview: async ({status = 'all', page = 1, perPage = 15, signal = undefined,} = {}) => {
        const allowedStatuses = [
            'all',
            'pending',
            'paid',
        ];

        if (!allowedStatuses.includes(status)) {
            throw new Error('A valid billing status is required.');
        }

        if (!Number.isInteger(Number(page)) || Number(page) < 1) {
            throw new Error('A valid page number is required.');
        }

        if (!Number.isInteger(Number(perPage)) || Number(perPage) < 1 || Number(perPage) > 50) {
            throw new Error('Per page must be between 1 and 50.'
            );
        }

        const query = new URLSearchParams({
            status,
            page: String(page),
            per_page: String(perPage),
        });

        const response = await request(`/provider/billing-overview?${query.toString()}`,
            {
                method: 'GET',
                signal,
            }
        );

        return {
            batches: Array.isArray(response?.data) ? response.data : [],
            filters: Array.isArray(response?.filters) ? response.filters : [],
            meta: response?.meta ?? {
                current_page: 1,
                last_page: 1,
                per_page: perPage,
                total: 0,
                has_more_pages: false,
            },
            message: response?.message ?? null,
        };
    },
    confirmBillingBatch: async ({
                                    batchId,
                                }) => {
        const response = await request(
            `/provider/billing-overview/${batchId}/confirm`,
            {
                method: 'PATCH',
            }
        );

        return {
            batch: response?.data ?? null,
            message: response?.message ?? null,
        };
    },

    downloadBillingBatch: async ({
                                     batchId,
                                     signal = undefined,
                                 }) => {
        if (!batchId) {
            throw new Error(
                'A payment batch ID is required.'
            );
        }

        return requestBinary(
            `/provider/billing-overview/${encodeURIComponent(batchId)}/download`,
            {
                method: 'GET',
                signal,
            }
        );
    },
};