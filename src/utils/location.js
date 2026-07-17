export const validateProviderLocation = ({latitude, longitude, accuracy,}) => {
    if (
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude)
    ) {
        throw new Error(
            'A valid provider location is required.'
        );
    }

    if (!Number.isFinite(accuracy)) {
        throw new Error(
            'Location accuracy is unavailable.'
        );
    }
};