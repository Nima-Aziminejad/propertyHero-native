import {useActiveScreenEffect} from './useActiveScreenEffect';
import {
    useCallback,
    useState,
} from 'react';
import {showMessage} from 'react-native-flash-message';
import {providerApi} from "../api";
import {
    getRequestErrorMessage,
} from '../utils/providerJobUtils';

const getLoadError = (requestError) => {
    if (requestError?.status === 401) {
        return 'Your session has expired. Please log in again.';
    }

    if (requestError?.status === 403) {
        return 'You are not assigned to this job.';
    }

    if (requestError?.status === 404) {
        return 'This job could not be found.';
    }

    return (
        requestError?.message ||
        'Unable to load the job.'
    );
};

const getLocationPayload = (providerLocation) => {
    if (providerLocation?.reviewSimulation === true) return {reviewSimulation: true};
    const latitude =
        providerLocation?.coords?.latitude;

    const longitude =
        providerLocation?.coords?.longitude;

    const accuracy =
        providerLocation?.coords?.accuracy;

    if (
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude)
    ) {
        throw new Error(
            'Your current location is unavailable.'
        );
    }

    if (!Number.isFinite(accuracy)) {
        throw new Error(
            'Your location accuracy is unavailable.'
        );
    }

    return {
        latitude,
        longitude,
        accuracy,
    };
};

const useProviderJobDetails = (jobId) => {
    const [booking, setBooking] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [clockAction, setClockAction] =
        useState(null);

    const fetchBooking = useCallback(
        async (signal = undefined) => {
            if (!jobId) {
                setError('Job ID was not provided.');
                setLoading(false);
                return;
            }

            setLoading(true);
            setError(null);

            try {
                const result = await providerApi.job({
                    jobId,
                    signal,
                });

                if (!signal?.aborted) setBooking(result);
            } catch (requestError) {
                if (
                    requestError?.code
                    === 'REQUEST_ABORTED'
                ) {
                    return;
                }

                console.error(
                    'Failed to fetch provider job:',
                    requestError?.data ||
                    requestError?.message
                );

                setError(
                    getLoadError(requestError)
                );
            } finally {
                if (!signal?.aborted) setLoading(false);
            }
        },
        [jobId]
    );

    useActiveScreenEffect(useCallback(() => {
        const controller =
            new AbortController();

        fetchBooking(controller.signal);

        return () => controller.abort();
    }, [fetchBooking]));

    const performLocationAction = useCallback(
        async ({
                   action,
                   providerLocation,
                   requestAction,
                   successMessage,
                   fallbackMessage,
               }) => {
            if (
                !jobId ||
                clockAction ||
                !providerLocation
            ) {
                return false;
            }

            let location;

            try {
                location =
                    getLocationPayload(
                        providerLocation
                    );
            } catch (locationError) {
                showMessage({
                    message:
                    locationError.message,
                    type: 'danger',
                });

                return false;
            }

            setClockAction(action);

            try {
                const result =
                    await requestAction({
                        jobId,
                        ...location,
                    });

                setBooking(result);

                showMessage({
                    message: location.reviewSimulation
                        ? 'Demo action completed. No GPS location was recorded.'
                        : successMessage,
                    type: 'success',
                });

                return true;
            } catch (requestError) {
                console.error(
                    `Failed to ${action} job:`,
                    requestError?.data ||
                    requestError?.message ||
                    requestError
                );

                showMessage({
                    message:
                        getRequestErrorMessage(
                            requestError,
                            fallbackMessage
                        ),
                    type: 'danger',
                });

                return false;
            } finally {
                setClockAction(null);
            }
        },
        [jobId, clockAction]
    );

    const startJob = useCallback(
        async (providerLocation) => {
            return performLocationAction({
                action: 'start',
                providerLocation,
                requestAction:
                providerApi.startJob,
                successMessage:
                    'Job started. Your clock-in time and location were recorded.',
                fallbackMessage:
                    'Unable to start this job.',
            });
        },
        [performLocationAction]
    );

    const pauseJob = useCallback(async () => {
        if (!jobId || clockAction) {
            return false;
        }

        setClockAction('pause');

        try {
            const result =
                await providerApi.pauseJob({
                    jobId,
                });

            setBooking(result);

            showMessage({
                message: 'Job paused.',
                type: 'success',
            });

            return true;
        } catch (requestError) {
            console.error(
                'Failed to pause job:',
                requestError?.data ||
                requestError?.message ||
                requestError
            );

            showMessage({
                message:
                    getRequestErrorMessage(
                        requestError,
                        'Unable to pause this job.'
                    ),
                type: 'danger',
            });

            return false;
        } finally {
            setClockAction(null);
        }
    }, [jobId, clockAction]);

    const resumeJob = useCallback(
        async (providerLocation) => {
            return performLocationAction({
                action: 'resume',
                providerLocation,
                requestAction:
                providerApi.resumeJob,
                successMessage:
                    'Job resumed.',
                fallbackMessage:
                    'Unable to resume this job.',
            });
        },
        [performLocationAction]
    );

    const finishJob = useCallback(
        async (providerLocation) => {
            return performLocationAction({
                action: 'finish',
                providerLocation,
                requestAction:
                providerApi.finishJob,
                successMessage:
                    'Job completed. The completion time and location were recorded.',
                fallbackMessage:
                    'Unable to finish this job.',
            });
        },
        [performLocationAction]
    );

    const updateBooking = useCallback(
        (bookingOrUpdater) => {
            setBooking((currentBooking) => {
                if (
                    typeof bookingOrUpdater ===
                    'function'
                ) {
                    return bookingOrUpdater(
                        currentBooking
                    );
                }

                if (!bookingOrUpdater) {
                    return currentBooking;
                }

                return bookingOrUpdater;
            });
        },
        []
    );

    return {
        booking,
        loading,
        error,
        clockAction,
        fetchBooking,
        startJob,
        pauseJob,
        resumeJob,
        finishJob,
        updateBooking,
    };
};

export default useProviderJobDetails;