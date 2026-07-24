import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';

import * as Location from 'expo-location';

import {
    providerApi,
} from '../api';

import {
    calculateDistanceMeters,
    getTodayYMD,
    isCompletedStatus,
} from '../utils/providerJobUtils';

import {
    getProviderJobPermissions,
} from '../utils/providerJobPermissions';

const WORK_STATUS_NOT_STARTED =
    'not-started';

const WORK_STATUS_IN_PROGRESS =
    'in-progress';

const WORK_STATUS_COMPLETED =
    'completed';

const LOCATION_SEND_INTERVAL_MS = 10000;
const LOCATION_WATCH_INTERVAL_MS = 10000;
const LOCATION_WATCH_DISTANCE_METERS = 10;

const getFiniteNumber = (
    value
) => {
    if (
        value === null ||
        value === undefined ||
        value === ''
    ) {
        return null;
    }

    const numberValue =
        Number(value);

    return Number.isFinite(numberValue)
        ? numberValue
        : null;
};

const hasValidLocationCoordinates = (
    location
) => {
    const latitude =
        getFiniteNumber(
            location?.coords?.latitude
        );

    const longitude =
        getFiniteNumber(
            location?.coords?.longitude
        );

    const accuracy =
        getFiniteNumber(
            location?.coords?.accuracy
        );

    return (
        latitude !== null &&
        longitude !== null &&
        accuracy !== null
    );
};

const useProviderJobLocation = (
    booking,
    {
        onAutomaticallyCompleted,
    } = {}
) => {
    const [
        providerLocation,
        setProviderLocation,
    ] = useState(null);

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

    /*
     * Request control refs.
     */
    const sendingLocationRef =
        useRef(false);

    const lastSentAtRef =
        useRef(0);
    const bookingIdRef =
        useRef(null);

    const canManageJobRef =
        useRef(false);

    const workStatusRef =
        useRef(
            WORK_STATUS_NOT_STARTED
        );

    const providerLocationRef =
        useRef(null);

    const onAutomaticallyCompletedRef =
        useRef(
            onAutomaticallyCompleted
        );

    const workStatus =
        booking?.clock
            ?.provider_work_status
        ?? WORK_STATUS_NOT_STARTED;

    const completed =
        isCompletedStatus(
            booking?.status
        ) ||
        workStatus ===
        WORK_STATUS_COMPLETED;

    const jobIsToday =
        booking?.schedule?.date ===
        getTodayYMD();

    const {
        isTeamJob,
        isLeader,
        canManageJob,
    } =
        getProviderJobPermissions(
            booking
        );
    bookingIdRef.current =
        booking?.id ?? null;

    canManageJobRef.current =
        canManageJob;

    workStatusRef.current =
        workStatus;

    onAutomaticallyCompletedRef.current =
        onAutomaticallyCompleted;

    const shouldWatchLocation =
        Boolean(booking?.id) &&
        canManageJob &&
        jobIsToday &&
        !completed;

    const updateProviderLocation =
        useCallback((location) => {
            if (
                !hasValidLocationCoordinates(
                    location
                )
            ) {
                return false;
            }

            providerLocationRef.current =
                location;

            setProviderLocation(
                location
            );

            setLocationError(null);

            return true;
        }, []);

    const sendActiveJobLocation =
        useCallback(
            async (
                location,
                {
                    force = false,
                } = {}
            ) => {
                const bookingId =
                    bookingIdRef.current;

                const currentWorkStatus =
                    workStatusRef.current;

                const currentCanManageJob =
                    canManageJobRef.current;

                if (
                    !bookingId ||
                    !currentCanManageJob ||
                    currentWorkStatus !==
                    WORK_STATUS_IN_PROGRESS
                ) {
                    return null;
                }

                if (
                    !hasValidLocationCoordinates(
                        location
                    )
                ) {
                    return null;
                }

                if (
                    sendingLocationRef.current
                ) {
                    return null;
                }

                const now =
                    Date.now();

                if (
                    !force &&
                    now -
                    lastSentAtRef.current
                    <
                    LOCATION_SEND_INTERVAL_MS
                ) {
                    return null;
                }

                const latitude =
                    Number(
                        location
                            .coords
                            .latitude
                    );

                const longitude =
                    Number(
                        location
                            .coords
                            .longitude
                    );

                const accuracy =
                    Number(
                        location
                            .coords
                            .accuracy
                    );

                sendingLocationRef.current =
                    true;
                lastSentAtRef.current =
                    now;

                try {
                    const response =
                        await providerApi
                            .sendJobLocation({
                                jobId:
                                bookingId,

                                latitude,

                                longitude,

                                accuracy,
                            });

                    if (
                        response
                            ?.automatically_completed
                    ) {
                        workStatusRef.current =
                            WORK_STATUS_COMPLETED;

                        onAutomaticallyCompletedRef
                            .current?.(
                            response?.data
                            ?? null
                        );
                    }

                    return response;
                } catch (
                    requestError
                    ) {
                    console.error(
                        'Failed to send provider location:',
                        requestError?.data ||
                        requestError?.message ||
                        requestError
                    );

                    return null;
                } finally {
                    sendingLocationRef.current =
                        false;
                }
            },
            []
        );
    useEffect(() => {
        if (!shouldWatchLocation) {
            providerLocationRef.current =
                null;

            setProviderLocation(null);

            setLocationPermission(
                null
            );

            setLocationLoading(false);

            setLocationError(null);

            sendingLocationRef.current =
                false;

            lastSentAtRef.current =
                0;

            return undefined;
        }

        let mounted = true;

        let locationSubscription =
            null;

        const beginLocationWatch =
            async () => {
                setLocationLoading(
                    true
                );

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
                        permission.status !==
                        'granted'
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
                                Location
                                    .Accuracy
                                    .High,
                            });

                    if (!mounted) {
                        return;
                    }

                    if (
                        updateProviderLocation(
                            currentLocation
                        )
                    ) {
                        await sendActiveJobLocation(
                            currentLocation,
                            {
                                force: true,
                            }
                        );
                    }

                    if (!mounted) {
                        return;
                    }

                    const subscription =
                        await Location
                            .watchPositionAsync(
                                {
                                    accuracy:
                                    Location
                                        .Accuracy
                                        .High,

                                    timeInterval:
                                    LOCATION_WATCH_INTERVAL_MS,

                                    distanceInterval:
                                    LOCATION_WATCH_DISTANCE_METERS,
                                },
                                (
                                    nextLocation
                                ) => {
                                    if (
                                        !mounted
                                    ) {
                                        return;
                                    }

                                    const accepted =
                                        updateProviderLocation(
                                            nextLocation
                                        );

                                    if (
                                        !accepted
                                    ) {
                                        return;
                                    }
                                    void sendActiveJobLocation(
                                        nextLocation
                                    );
                                }
                            );

                    if (!mounted) {
                        subscription.remove();

                        return;
                    }

                    locationSubscription =
                        subscription;
                } catch (
                    locationRequestError
                    ) {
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
                        setLocationLoading(
                            false
                        );
                    }
                }
            };

        void beginLocationWatch();

        return () => {
            mounted = false;

            locationSubscription
                ?.remove();

            locationSubscription =
                null;

            sendingLocationRef.current =
                false;
        };
    }, [
        booking?.id,
        shouldWatchLocation,
        sendActiveJobLocation,
        updateProviderLocation,
    ]);
    useEffect(() => {
        if (
            workStatus !==
            WORK_STATUS_IN_PROGRESS
        ) {
            return;
        }

        const currentLocation =
            providerLocationRef.current;

        if (!currentLocation) {
            return;
        }
        lastSentAtRef.current =
            0;

        void sendActiveJobLocation(
            currentLocation,
            {
                force: true,
            }
        );
    }, [
        booking?.id,
        workStatus,
        sendActiveJobLocation,
    ]);
    useEffect(() => {
        lastSentAtRef.current =
            0;

        sendingLocationRef.current =
            false;
    }, [booking?.id]);

    const proximity =
        useMemo(() => {
            const jobLatitude =
                getFiniteNumber(
                    booking?.location
                        ?.latitude
                );

            const jobLongitude =
                getFiniteNumber(
                    booking?.location
                        ?.longitude
                );

            const providerLatitude =
                getFiniteNumber(
                    providerLocation
                        ?.coords
                        ?.latitude
                );

            const providerLongitude =
                getFiniteNumber(
                    providerLocation
                        ?.coords
                        ?.longitude
                );

            const configuredStartDistance =
                getFiniteNumber(
                    booking?.location
                        ?.start_tolerance_meters
                );

            const configuredResumeDistance =
                getFiniteNumber(
                    booking?.location
                        ?.resume_tolerance_meters
                );

            const configuredFinishDistance =
                getFiniteNumber(
                    booking?.location
                        ?.finish_tolerance_meters
                );

            const startAllowedDistance =
                configuredStartDistance
                ?? 150;

            const resumeAllowedDistance =
                configuredResumeDistance
                ?? 150;

            const finishAllowedDistance =
                configuredFinishDistance
                ?? 150;

            const hasJobCoordinates =
                jobLatitude !== null &&
                jobLongitude !== null;

            const hasProviderCoordinates =
                providerLatitude !==
                null &&
                providerLongitude !==
                null;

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
                    distanceFromJob !==
                    null &&
                    distanceFromJob <=
                    startAllowedDistance,

                isNearJobForResume:
                    distanceFromJob !==
                    null &&
                    distanceFromJob <=
                    resumeAllowedDistance,

                isOutsideFinishDistance:
                    distanceFromJob !==
                    null &&
                    distanceFromJob >
                    finishAllowedDistance,
            };
        }, [
            booking?.location
                ?.latitude,

            booking?.location
                ?.longitude,

            booking?.location
                ?.start_tolerance_meters,

            booking?.location
                ?.resume_tolerance_meters,

            booking?.location
                ?.finish_tolerance_meters,

            providerLocation,
        ]);

    return {
        providerLocation,

        locationPermission,

        locationLoading,

        locationError,

        workStatus,

        isTeamJob,

        isLeader,

        canManageJob,

        isWatchingLocation:
        shouldWatchLocation,

        isSendingLocation:
        sendingLocationRef.current,

        ...proximity,
    };
};

export default useProviderJobLocation;