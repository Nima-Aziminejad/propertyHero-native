export const displayValue = (value) => {
    if (value === null || value === undefined || value === '') {
        return '—';
    }

    if (typeof value === 'string' || typeof value === 'number') {
        return String(value);
    }

    return '—';
};

export const getTodayYMD = () => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
};

export const normalizeStatus = (status) => (
    String(status || '').trim().toLowerCase()
);

export const isCompletedStatus = (status) => (
    ['completed', 'done', 'finished'].includes(normalizeStatus(status))
);

export const getRequestErrorMessage = (requestError, fallbackMessage) => {
    const errors = requestError?.errors;

    if (errors && typeof errors === 'object') {
        for (const messages of Object.values(errors)) {
            if (Array.isArray(messages) && messages.length > 0) {
                return messages[0];
            }

            if (typeof messages === 'string') {
                return messages;
            }
        }
    }

    return (
        requestError?.data?.message ||
        requestError?.message ||
        fallbackMessage
    );
};

const degreesToRadians = (degrees) => degrees * (Math.PI / 180);

export const calculateDistanceMeters = (
    latitudeOne,
    longitudeOne,
    latitudeTwo,
    longitudeTwo
) => {
    const earthRadius = 6371000;
    const latitudeDifference = degreesToRadians(latitudeTwo - latitudeOne);
    const longitudeDifference = degreesToRadians(longitudeTwo - longitudeOne);
    const latitudeOneRadians = degreesToRadians(latitudeOne);
    const latitudeTwoRadians = degreesToRadians(latitudeTwo);

    const a =
        Math.sin(latitudeDifference / 2) ** 2 +
        Math.cos(latitudeOneRadians) *
        Math.cos(latitudeTwoRadians) *
        Math.sin(longitudeDifference / 2) ** 2;

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return earthRadius * c;
};
