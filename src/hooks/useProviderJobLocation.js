import {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from 'react';

import * as Location from 'expo-location';

import {
    getProviderJobPermissions,
} from '../utils/providerJobPermissions';
import {
    getTodayYMD,
} from '../utils/providerJobUtils';

const WORK_STATUS_NOT_STARTED =
    'not-started';
const WORK_STATUS_PAUSED =
    'paused';

const DEFAULT_START_TOLERANCE_METERS = 150;
const DEFAULT_RESUME_TOLERANCE_METERS = 150;

const hasValidLocationCoordinates = (
    location
) => {
    const latitude =
        location?.coords?.latitude;

    const longitude =
        location?.coords?.longitude;

    const accuracy =
        location?.coords?.accuracy;

    return (
        Number.isFinite(latitude) &&
        Number.isFinite(longitude) &&
        Number.isFinite(accuracy)
    );
};

const toFiniteCoordinate = (value) => {
    if (
        value === null ||
        value === undefined ||
        value === ''
    ) {
        return null;
    }

    const parsedValue = Number(value);

    return Number.isFinite(parsedValue)
        ? parsedValue
        : null;
};

const toPositiveNumber = (
    value,
    fallback
) => {
    const parsedValue = Number(value);

    return (
        Number.isFinite(parsedValue) &&
        parsedValue > 0
    )
        ? parsedValue
        : fallback;
};

const toRadians = (degrees) =>
    degrees * (Math.PI / 180);

const calculateDistanceMeters = (
    latitude1,
    longitude1,
    latitude2,
    longitude2
) => {
    const earthRadiusMeters = 6371000;

    const latitudeDelta = toRadians(
        latitude2 - latitude1
    );
    const longitudeDelta = toRadians(
        longitude2 - longitude1
    );

    const startLatitude =
        toRadians(latitude1);
    const endLatitude =
        toRadians(latitude2);

    const haversine =
        Math.sin(latitudeDelta / 2) ** 2 +
        Math.cos(startLatitude) *
        Math.cos(endLatitude) *
        Math.sin(longitudeDelta / 2) ** 2;

    const angularDistance =
        2 * Math.atan2(
            Math.sqrt(haversine),
            Math.sqrt(1 - haversine)
        );

    return earthRadiusMeters * angularDistance;
};

const useProviderJobLocation = (
    booking
) => {
    const [
        proximityLoading,
        setProximityLoading,
    ] = useState(false);

    const [
        actionLocationLoading,
        setActionLocationLoading,
    ] = useState(false);

    const [
        locationError,
        setLocationError,
    ] = useState(null);

    const [
        providerLocation,
        setProviderLocation,
    ] = useState(null);

    const reviewSimulation = booking?.release_demo === true && booking?.review_simulation === true;

    const workStatus =
        booking?.clock
            ?.provider_work_status
        ?? WORK_STATUS_NOT_STARTED;

    const {
        isTeamJob,
        isLeader,
        canManageJob,
    } = getProviderJobPermissions(
        booking
    );

    const jobLatitude =
        toFiniteCoordinate(
            booking?.location?.latitude
        );

    const jobLongitude =
        toFiniteCoordinate(
            booking?.location?.longitude
        );

    const startToleranceMeters =
        toPositiveNumber(
            booking?.location
                ?.start_tolerance_meters,
            DEFAULT_START_TOLERANCE_METERS
        );

    const resumeToleranceMeters =
        toPositiveNumber(
            booking?.location
                ?.resume_tolerance_meters,
            DEFAULT_RESUME_TOLERANCE_METERS
        );

    const jobIsToday = reviewSimulation ||
        booking?.schedule?.date ===
        getTodayYMD();

    const shouldWatchForStart =
        canManageJob &&
        jobIsToday &&
        workStatus ===
        WORK_STATUS_NOT_STARTED &&
        booking?.clock?.can_start === true;

    const shouldWatchForResume =
        canManageJob &&
        jobIsToday &&
        workStatus ===
        WORK_STATUS_PAUSED &&
        booking?.clock?.can_resume === true;

    const shouldWatchProximity = !reviewSimulation &&
        (
            shouldWatchForStart ||
            shouldWatchForResume
        ) &&
        jobLatitude !== null &&
        jobLongitude !== null;

    useEffect(() => {
        let active = true;
        let subscription = null;

        if (!shouldWatchProximity) {
            setProximityLoading(false);
            return () => {
                active = false;
            };
        }

        setProximityLoading(true);
        setLocationError(null);

        const startLocalProximityWatch =
            async () => {
                const permission =
                    await Location
                        .requestForegroundPermissionsAsync();

                if (
                    permission.status !==
                    'granted'
                ) {
                    throw new Error(
                        'Location permission is required to start or resume this job.'
                    );
                }

                subscription =
                    await Location
                        .watchPositionAsync(
                            {
                                accuracy:
                                Location.Accuracy.High,
                                timeInterval: 5000,
                                distanceInterval: 5,
                            },
                            (currentLocation) => {
                                if (!active) {
                                    return;
                                }

                                if (
                                    !hasValidLocationCoordinates(
                                        currentLocation
                                    )
                                ) {
                                    setLocationError(
                                        'Your current location is unavailable. Please try again.'
                                    );
                                    setProximityLoading(false);
                                    return;
                                }

                                setProviderLocation(
                                    currentLocation
                                );
                                setLocationError(null);
                                setProximityLoading(false);
                            }
                        );
            };

        void startLocalProximityWatch()
            .catch((error) => {
                if (!active) {
                    return;
                }

                setLocationError(
                    error?.message ||
                    'Unable to determine your current location.'
                );
                setProximityLoading(false);
            });

        return () => {
            active = false;

            if (subscription) {
                subscription.remove();
            }
        };
    }, [
        shouldWatchProximity,
    ]);

    const distanceFromJobMeters =
        useMemo(() => {
            if (
                !hasValidLocationCoordinates(
                    providerLocation
                ) ||
                jobLatitude === null ||
                jobLongitude === null
            ) {
                return null;
            }

            return calculateDistanceMeters(
                providerLocation.coords.latitude,
                providerLocation.coords.longitude,
                jobLatitude,
                jobLongitude
            );
        }, [
            jobLatitude,
            jobLongitude,
            providerLocation,
        ]);

    const isNearJobForStart = reviewSimulation ||
        Number.isFinite(
            distanceFromJobMeters
        ) &&
        distanceFromJobMeters <=
        startToleranceMeters;

    const isNearJobForResume = reviewSimulation ||
        Number.isFinite(
            distanceFromJobMeters
        ) &&
        distanceFromJobMeters <=
        resumeToleranceMeters;

    const getCurrentProviderLocation =
        useCallback(async () => {
            if (reviewSimulation) return {reviewSimulation: true};
            setActionLocationLoading(true);
            setLocationError(null);

            try {
                const permission =
                    await Location
                        .requestForegroundPermissionsAsync();

                if (
                    permission.status !==
                    'granted'
                ) {
                    throw new Error(
                        'Location permission is required for this job action.'
                    );
                }

                const currentLocation =
                    await Location
                        .getCurrentPositionAsync({
                            accuracy:
                            Location.Accuracy.High,
                        });

                if (
                    !hasValidLocationCoordinates(
                        currentLocation
                    )
                ) {
                    throw new Error(
                        'Your current location is unavailable. Please try again.'
                    );
                }

                setProviderLocation(
                    currentLocation
                );

                return currentLocation;
            } catch (error) {
                const message =
                    error?.message ||
                    'Unable to determine your current location.';

                setLocationError(message);

                throw error instanceof Error
                    ? error
                    : new Error(message);
            } finally {
                setActionLocationLoading(false);
            }
        }, [reviewSimulation]);

    return {
        locationLoading:
            proximityLoading ||
            actionLocationLoading,
        locationError,
        providerLocation,
        distanceFromJobMeters,
        startToleranceMeters,
        resumeToleranceMeters,
        isNearJobForStart,
        isNearJobForResume,
        workStatus,
        isTeamJob,
        isLeader,
        canManageJob,
        getCurrentProviderLocation,
    };
};

export default useProviderJobLocation;