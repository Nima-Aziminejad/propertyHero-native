import {request} from './client';

const buildQuery = (params = {}) => {
    const query = Object.entries(params)
        .filter(([, value]) => value !== null && value !== undefined && value !== '')
        .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
        .join('&');

    return query ? `?${query}` : '';
};

const normalizeCalendarDate = (value) => {
    if (!value) {
        return null;
    }

    const raw = String(value).trim();
    const direct = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);

    if (direct) {
        return `${direct[1]}-${direct[2]}-${direct[3]}`;
    }

    const parsed = new Date(value);

    if (Number.isNaN(parsed.getTime())) {
        return null;
    }

    const year = parsed.getFullYear();
    const month = String(parsed.getMonth() + 1).padStart(2, '0');
    const day = String(parsed.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
};

const getCalendarStatus = (item) => {
    if (item?.item_type === 'booking') {
        return 'unassigned';
    }

    const status = String(item?.status || '').toLowerCase();

    if (status === 'completed') {
        return 'completed';
    }

    if (status === 'cancel' || status === 'cancelled') {
        return 'cancelled';
    }

    if (status === 'in-progress' && item?.is_past_job) {
        return 'incomplete';
    }

    return 'upcoming';
};

const normalizeCustomerCalendarItem = (item) => {
    if (!item || typeof item !== 'object') {
        return null;
    }

    const itemType = item.item_type === 'booking' ? 'booking' : 'job';
    const providerType = String(item?.provider?.type || '').toLowerCase();

    return {
        ...item,
        calendarId: item.calendar_id || `${itemType}-${item.id}`,
        itemType,
        bookingId: item.booking_id ? String(item.booking_id) : null,
        jobId: item.job_id ? String(item.job_id) : null,
        date: normalizeCalendarDate(item.scheduled_at),
        time: item.arrival_time || null,
        type: item.frequency || null,
        title: item.service || 'Cleaning Service',
        providerName: item?.provider?.name || null,
        providerType: item?.provider?.type || null,
        assignment_type: itemType === 'booking' ? 'Unassigned' : providerType.includes('team') ? 'Team' : 'Individual',
        calendarStatus: getCalendarStatus(item),
    };
};

const validateYearMonth = (year, month) => {
    if (!Number.isInteger(Number(year))) {
        throw new Error('A valid year is required.');
    }

    if (!Number.isInteger(Number(month)) || Number(month) < 1 || Number(month) > 12) {
        throw new Error('A valid month between 1 and 12 is required.');
    }
};

const validateId = (value, label) => {
    if (!value) {
        throw new Error(`${label} is required.`);
    }
};

export const customerApi = {
    searchAddresses: async ({input, sessionToken, signal}) => {
        const data = await request(
            `/customer/address-autocomplete${buildQuery({
                input,
                session_token: sessionToken,
            })}`,
            {
                method: 'GET',
                signal,
            }
        );

        return Array.isArray(data?.suggestions)
            ? data.suggestions
            : [];
    },

    getAddressDetails: async ({placeId, sessionToken, signal}) => {
        const data = await request(
            `/customer/address-details${buildQuery({
                place_id: placeId,
                session_token: sessionToken,
            })}`,
            {
                method: 'GET',
                signal,
            }
        );

        return data?.address || null;
    },

    updateProfile: async (payload) => {
        return request('/customer/profile', {
            method: 'PUT',
            body: JSON.stringify(payload),
        });
    },
    updateBusinessDetails: async (payload) => {
        return request('/customer/business-details', {
            method: 'PUT',
            body: JSON.stringify(payload),
        });
    },

    makeDefaultAddress: async (addressId) => {
        return request(`/customer/addresses/${addressId}/default`, {
            method: 'PUT',
        });
    },
    notifications: async ({signal = undefined,} = {}) => {
        const data = await request(
            '/customer/notifications/get',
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
            `/customer/notifications/${preferenceId}/channel`,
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

    calendar: async ({year, month, signal = undefined}) => {
        validateYearMonth(year, month);

        const data = await request(`/customer/jobs${buildQuery({year, month})}`,
            {
                method: 'GET',
                signal,
            }
        );

        const payload = data?.data ?? data ?? {};

        const bookings = Array.isArray(payload?.bookings)
            ? payload.bookings.map(normalizeCustomerCalendarItem).filter(Boolean) : [];

        const jobs = Array.isArray(payload?.jobs)
            ? payload.jobs.map(normalizeCustomerCalendarItem).filter(Boolean) : [];

        return {
            bookings,
            jobs,
            items: [...bookings, ...jobs],
            period: payload?.period ?? {
                year: Number(year),
                month: Number(month),
            },
        };
    },

    booking: async ({bookingId, signal = undefined}) => {
        validateId(bookingId, 'Booking ID');

        const data = await request(
            `/customer/bookings/${encodeURIComponent(String(bookingId))}`,
            {
                method: 'GET',
                signal,
            }
        );

        return data?.data ?? data;
    },

    job: async ({jobId, signal = undefined}) => {
        validateId(jobId, 'Job ID');

        const data = await request(
            `/customer/jobs/${encodeURIComponent(String(jobId))}`,
            {
                method: 'GET',
                signal,
            }
        );

        return data?.data ?? data;
    },

    submitJobComment: async ({jobId, providerType, providerId, rating, comment, signal = undefined,}) => {
        validateId(jobId, 'Job ID');
        validateId(providerId, 'Provider ID');
        if (!['User', 'TeamProvider'].includes(providerType)) {
            throw new Error(
                'Provider type is invalid.'
            );
        }

        const numericRating = Number(rating);

        if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
            throw new Error('Please select a rating between 1 and 5.');
        }

        const data = await request(
            `/customer/jobs/${encodeURIComponent(String(jobId))}/comment`,
            {
                method: 'POST',
                body: JSON.stringify({
                    providerType,
                    providerId,
                    rating: numericRating,
                    comment: String(comment || '').trim() || null,
                }),
                signal,
            }
        );

        return data?.data ?? data;
    },

    supportTickets: async ({jobId, signal = undefined}) => {
        validateId(jobId, 'Job ID');
        const response = await request(`/customer/jobs/${encodeURIComponent(jobId)}/tickets`, {method:'GET', signal});
        return response?.data ?? [];
    },
    supportTicket: async ({ticketId, signal = undefined}) => {
        const response = await request(`/customer/tickets/${encodeURIComponent(ticketId)}`, {method:'GET',signal});
        return response?.data;
    },
    createSupportTicket: async ({jobId, formData}) => {
        const response = await request(`/customer/jobs/${encodeURIComponent(jobId)}/tickets`, {
            method: 'POST', body: formData, isMultipart: true,
        });
        return response?.data;
    },
    replySupportTicket: async ({ticketId, formData}) => {
        const response = await request(`/customer/tickets/${encodeURIComponent(ticketId)}/messages`, {
            method: 'POST', body: formData, isMultipart: true,
        });
        return response?.data;
    },
    quoteMeta: async ({signal = undefined} = {}) => {
        const data = await request('/customer/quotes/meta', {
            method: 'GET',
            signal,
        });

        return {
            services: Array.isArray(data?.services) ? data.services : [],
            defaultAddress: data?.default_address ?? null,
        };
    },

    quotes: async ({page = 1, perPage = 20, search = '', signal = undefined} = {}) => {
        const data = await request(
            `/customer/quotes${buildQuery({
                page,
                per_page: perPage,
                search,
            })}`,
            {
                method: 'GET',
                signal,
            }
        );

        return {
            items: Array.isArray(data?.data) ? data.data : [],
            pagination: data?.pagination ?? null,
        };
    },

    quote: async ({quoteId, signal = undefined}) => {
        validateId(quoteId, 'Quote ID');

        const data = await request(
            `/customer/quotes/${encodeURIComponent(String(quoteId))}`,
            {
                method: 'GET',
                signal,
            }
        );

        return data?.data ?? data;
    },

    createQuote: async ({formData, signal = undefined}) => {
        if (!(formData instanceof FormData)) {
            throw new Error('Quote form data is required.');
        }

        const data = await request('/customer/quotes', {
            method: 'POST',
            body: formData,
            isMultipart: true,
            signal,
        });

        return data?.data ?? data;
    },

    cancelQuote: async ({quoteId, signal = undefined}) => {
        validateId(quoteId, 'Quote ID');

        return request(
            `/customer/quotes/${encodeURIComponent(String(quoteId))}/cancel`,
            {
                method: 'POST',
                signal,
            }
        );
    },

    acceptQuote: async ({quoteId, signal = undefined}) => {
        validateId(quoteId, 'Quote ID');

        return request(
            `/customer/quotes/${encodeURIComponent(String(quoteId))}/accept`,
            {
                method: 'POST',
                signal,
            }
        );
    },

    rejectQuote: async ({quoteId, reason = null, signal = undefined}) => {
        validateId(quoteId, 'Quote ID');

        return request(
            `/customer/quotes/${encodeURIComponent(String(quoteId))}/reject`,
            {
                method: 'POST',
                body: JSON.stringify({reason}),
                signal,
            }
        );
    },

    counterQuote: async ({
                             quoteId,
                             price = null,
                             durationMinutes = null,
                             date = null,
                             time = null,
                             conditions = null,
                             message,
                             signal = undefined,
                         }) => {
        validateId(quoteId, 'Quote ID');

        const trimmedMessage = String(message || '').trim();

        if (!trimmedMessage) {
            throw new Error('Please enter the changes you would like to request.');
        }

        return request(
            `/customer/quotes/${encodeURIComponent(String(quoteId))}/counter`,
            {
                method: 'POST',
                body: JSON.stringify({
                    price: price === '' ? null : price,
                    duration_minutes: durationMinutes === '' ? null : durationMinutes,
                    date: date || null,
                    time: time || null,
                    conditions: conditions || null,
                    message: trimmedMessage,
                }),
                signal,
            }
        );
    },

};