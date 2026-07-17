import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import * as Location from 'expo-location';
import {api} from '../api/client';
import {
    calculateDistanceMeters,
    getTodayYMD,
    isCompletedStatus,
} from '../utils/providerJobUtils';

const WORK_STATUS_NOT_STARTED = 'not-started';
const WORK_STATUS_IN_PROGRESS = 'in-progress';
const WORK_STATUS_PAUSED = 'paused';
const WORK_STATUS_COMPLETED = 'completed';

const useProviderJobLocation = (
    booking,
    {
        onAutomaticallyCompleted,
    } = {}
) => {
    const [providerLocation, setProviderLocation] =
        useState(null);

    const [
        locationPermission,
        setLocationPermission,
    ] = useState(null);

    const [
        locationLoading,
        setLocationLoading,
    ] = useState(false);

    const [
        locationError,
        setLocationError,
    ] = useState(null);

    const sendingLocationRef = useRef(false);
    const lastSentAtRef = useRef(0);

    const completed =
        isCompletedStatus(booking?.status) ||
        booking?.clock?.provider_work_status
        === WORK_STATUS_COMPLETED;

    const jobIsToday =
        booking?.schedule?.date === getTodayYMD();

    const workStatus =
        booking?.clock?.provider_work_status
        ?? WORK_STATUS_NOT_STARTED;

    const shouldWatchLocation =
        Boolean(booking) &&
        jobIsToday &&
        !completed;

    const sendActiveJobLocation =
        useCallback(
            async (location) => {
                if (
                    !booking?.id ||
                    workStatus
                    !== WORK_STATUS_IN_PROGRESS
                ) {
                    return;
                }

                if (sendingLocationRef.current) {
                    return;
                }

                const now = Date.now();

                /*
                 * Avoid sending too many requests if the
                 * phone produces frequent GPS updates.
                 */
                if (
                    now - lastSentAtRef.current
                    < 10000
                ) {
                    return;
                }

                const latitude =
                    location?.coords?.latitude;

                const longitude =
                    location?.coords?.longitude;

                const accuracy =
                    location?.coords?.accuracy;

                if (
                    !Number.isFinite(latitude) ||
                    !Number.isFinite(longitude) ||
                    !Number.isFinite(accuracy)
                ) {
                    return;
                }

                sendingLocationRef.current = true;
                lastSentAtRef.current = now;

                try {
                    const response =
                        await api.providerJobLocation({
                            jobId: booking.id,
                            latitude,
                            longitude,
                            accuracy,
                        });

                    if (
                        response
                            ?.automatically_completed
                    ) {
                        const updatedBooking =
                            response?.data ?? null;

                        onAutomaticallyCompleted?.(
                            updatedBooking
                        );
                    }
                } catch (requestError) {
                    /*
                     * Do not show a message for every failed
                     * location update. Network failures can
                     * happen while the provider is travelling.
                     */
                    console.error(
                        'Failed to send provider location:',
                        requestError?.data ||
                        requestError?.message ||
                        requestError
                    );
                } finally {
                    sendingLocationRef.current = false;
                }
            },
            [
                booking?.id,
                workStatus,
                onAutomaticallyCompleted,
            ]
        );

    useEffect(() => {
        if (!shouldWatchLocation) {
            return undefined;
        }

        let locationSubscription = null;
        let mounted = true;

        const beginLocationWatch = async () => {
            setLocationLoading(true);
            setLocationError(null);

            try {
                const permission =
                    await Location
                        .requestForegroundPermissionsAsync();

                if (!mounted) {
                    return;
                }

                setLocationPermission(
                    permission.status
                );

                if (
                    permission.status
                    !== 'granted'
                ) {
                    setLocationError(
                        'Location permission is required to manage this job.'
                    );

                    return;
                }

                const currentLocation =
                    await Location
                        .getCurrentPositionAsync({
                            accuracy:
                            Location.Accuracy.High,
                        });

                if (!mounted) {
                    return;
                }

                setProviderLocation(
                    currentLocation
                );

                if (
                    workStatus
                    === WORK_STATUS_IN_PROGRESS
                ) {
                    await sendActiveJobLocation(
                        currentLocation
                    );
                }

                locationSubscription =
                    await Location.watchPositionAsync(
                        {
                            accuracy:
                            Location.Accuracy.High,

                            distanceInterval: 10,

                            timeInterval: 50000,
                        },
                        (nextLocation) => {
                            if (!mounted) {
                                return;
                            }

                            setProviderLocation(
                                nextLocation
                            );

                            setLocationError(null);

                            if (
                                workStatus
                                === WORK_STATUS_IN_PROGRESS
                            ) {
                                sendActiveJobLocation(
                                    nextLocation
                                );
                            }
                        }
                    );
            } catch (locationRequestError) {
                console.error(
                    'Failed to get provider location:',
                    locationRequestError
                );

                if (mounted) {
                    setLocationError(
                        'Unable to determine your current location.'
                    );
                }
            } finally {
                if (mounted) {
                    setLocationLoading(false);
                }
            }
        };

        beginLocationWatch();

        return () => {
            mounted = false;
            locationSubscription?.remove();
        };
    }, [
        shouldWatchLocation,
        workStatus,
        sendActiveJobLocation,
    ]);

    const proximity = useMemo(() => {
        const jobLatitude = Number(
            booking?.location?.latitude
        );

        const jobLongitude = Number(
            booking?.location?.longitude
        );

        const providerLatitude = Number(
            providerLocation?.coords?.latitude
        );

        const providerLongitude = Number(
            providerLocation?.coords?.longitude
        );

        const startAllowedDistance = Number(
            booking?.location
                ?.start_tolerance_meters
            || 150
        );

        const resumeAllowedDistance = Number(
            booking?.location
                ?.resume_tolerance_meters
            || 150
        );

        const finishAllowedDistance = Number(
            booking?.location
                ?.finish_tolerance_meters
            || 150
        );

        const hasJobCoordinates =
            Number.isFinite(jobLatitude) &&
            Number.isFinite(jobLongitude);

        const hasProviderCoordinates =
            Number.isFinite(
                providerLatitude
            ) &&
            Number.isFinite(
                providerLongitude
            );

        const distanceFromJob =
            hasJobCoordinates &&
            hasProviderCoordinates
                ? calculateDistanceMeters(
                    providerLatitude,
                    providerLongitude,
                    jobLatitude,
                    jobLongitude
                )
                : null;

        return {
            distanceFromJob,

            startAllowedDistance,
            resumeAllowedDistance,
            finishAllowedDistance,

            isNearJobForStart:
                distanceFromJob !== null &&
                distanceFromJob
                <= startAllowedDistance,

            isNearJobForResume:
                distanceFromJob !== null &&
                distanceFromJob
                <= resumeAllowedDistance,
        };
    }, [booking, providerLocation]);

    return {
        providerLocation,
        locationPermission,
        locationLoading,
        locationError,
        workStatus,
        ...proximity,
    };
};

export default useProviderJobLocation;