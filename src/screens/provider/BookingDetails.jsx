import React, {
    useCallback,
    useState,
} from 'react';
import {
    ActivityIndicator,
    Alert,
    Linking,
    ScrollView,
    View,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {showMessage} from 'react-native-flash-message';

import AppButton from '../../components/buttons/AppButton';
import AppText from '../../components/texts/AppText';

import {
    BookingHeader,
    CustomerProfile,
} from '../../components/bookingDetails/BookingDetailParts';

import {
    AccountSection,
    ClockSection,
    NotesSection,
    ScheduleSection,
    ServiceSection,
} from '../../components/bookingDetails/BookingDetailSections';

import JobActionSection from '../../components/bookingDetails/JobActionSection';
import FinishJobModal from '../../components/bookingDetails/FinishJobModal';
import JobMediaActions from '../../components/bookingDetails/JobMediaActions';
import PauseJobModal from '../../components/bookingDetails/PauseJobModal';
import useProviderJobDetails from '../../hooks/useProviderJobDetails';
import useProviderJobLocation from '../../hooks/useProviderJobLocation';

import {
    getTodayYMD,
    isCompletedStatus,
} from '../../utils/providerJobUtils';

import {
    styles,
} from '../../styles/bookingDetailsStyles';

const WORK_STATUS_NOT_STARTED = 'not-started';
const WORK_STATUS_IN_PROGRESS = 'in-progress';
const WORK_STATUS_PAUSED = 'paused';
const WORK_STATUS_COMPLETED = 'completed';

const BookingDetails = ({route}) => {
    const navigation = useNavigation();
    const jobId = route.params?.jobId;

    const [
        showFinishModal,
        setShowFinishModal,
    ] = useState(false);

    const [
        showPauseModal,
        setShowPauseModal,
    ] = useState(false);

    const {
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
    } = useProviderJobDetails(jobId);

    const handleAutomaticallyCompleted =
        useCallback(
            (updatedBooking) => {
                if (updatedBooking) {
                    updateBooking(updatedBooking);
                } else {
                    fetchBooking();
                }

                setShowPauseModal(false);
                setShowFinishModal(false);

                showMessage({
                    message:
                        'The job was completed automatically because you left the job location.',
                    type: 'info',
                });
            },
            [
                updateBooking,
                fetchBooking,
            ]
        );

    const {
        providerLocation,
        locationPermission,
        locationLoading,
        locationError,
        workStatus,
        isNearJobForStart,
        isNearJobForResume,
    } = useProviderJobLocation(
        booking,
        {
            onAutomaticallyCompleted:
            handleAutomaticallyCompleted,
        }
    );

    const handleCallCustomer =
        useCallback(async () => {
            const phone =
                booking?.customer?.phone;

            if (!phone) {
                Alert.alert(
                    'Phone unavailable',
                    'The customer does not have a phone number.'
                );

                return;
            }

            const phoneNumber =
                phone.replace(
                    /[^0-9+]/g,
                    ''
                );

            const url =
                `tel:${phoneNumber}`;

            const supported =
                await Linking.canOpenURL(url);

            if (!supported) {
                Alert.alert(
                    'Error',
                    'Phone calls are not supported on this device.'
                );

                return;
            }

            await Linking.openURL(url);
        }, [booking]);

    const handleGetDirections =
        useCallback(async () => {
            const address =
                booking?.location?.address;

            if (!address) {
                Alert.alert(
                    'Address unavailable',
                    'This job does not have an address.'
                );

                return;
            }

            const destination =
                encodeURIComponent(address);

            const url =
                'https://www.google.com/maps/dir/?api=1' +
                `&destination=${destination}` +
                '&travelmode=driving';

            const supported =
                await Linking.canOpenURL(url);

            if (!supported) {
                Alert.alert(
                    'Error',
                    'Unable to open Google Maps.'
                );

                return;
            }

            await Linking.openURL(url);
        }, [booking]);

    const handleStartJob =
        useCallback(async () => {
            await startJob(
                providerLocation
            );
        }, [
            providerLocation,
            startJob,
        ]);

    const handlePauseJob = useCallback(() => {
        setShowPauseModal(true);
    }, []);

    const handleConfirmPauseJob =
        useCallback(async () => {
            const pausedSuccessfully =
                await pauseJob();

            if (pausedSuccessfully) {
                setShowPauseModal(false);
            }
        }, [pauseJob]);

    const handleResumeJob =
        useCallback(async () => {
            await resumeJob(
                providerLocation
            );
        }, [
            providerLocation,
            resumeJob,
        ]);

    const handleCompleteJob =
        useCallback(async () => {
            const completedSuccessfully =
                await finishJob(
                    providerLocation
                );

            if (completedSuccessfully) {
                setShowFinishModal(false);
            }
        }, [
            finishJob,
            providerLocation,
        ]);

    if (loading) {
        return (
            <View
                style={
                    styles.loadingContainer
                }
            >
                <ActivityIndicator
                    size="large"
                />

                <AppText
                    style={styles.loadingText}
                >
                    Loading job details...
                </AppText>
            </View>
        );
    }

    if (error) {
        return (
            <View
                style={styles.errorContainer}
            >
                <AppText
                    style={styles.errorText}
                >
                    {error}
                </AppText>

                <AppButton
                    title="Try Again"
                    onPress={() =>
                        fetchBooking()
                    }
                    style={styles.retryButton}
                />
            </View>
        );
    }

    if (!booking) {
        return (
            <View
                style={styles.errorContainer}
            >
                <AppText
                    style={styles.errorText}
                >
                    Job data is unavailable.
                </AppText>
            </View>
        );
    }

    const completed =
        isCompletedStatus(
            booking.status
        ) ||
        workStatus
        === WORK_STATUS_COMPLETED;

    const jobIsToday =
        booking.schedule?.date
        === getTodayYMD();

    const hasStarted =
        Boolean(
            booking.clock?.started_at
        );

    const hasCompleted =
        Boolean(
            booking.clock?.completed_at
        );

    const hasLocation =
        Number.isFinite(
            providerLocation
                ?.coords?.latitude
        ) &&
        Number.isFinite(
            providerLocation
                ?.coords?.longitude
        ) &&
        Number.isFinite(
            providerLocation
                ?.coords?.accuracy
        );

    const locationGranted =
        locationPermission === 'granted';

    const canStartJob =
        booking.clock?.can_start !== false &&
        !completed &&
        jobIsToday &&
        workStatus
        === WORK_STATUS_NOT_STARTED &&
        locationGranted &&
        hasLocation &&
        isNearJobForStart &&
        !locationLoading;

    const canResumeJob =
        booking.clock?.can_resume !== false &&
        !completed &&
        jobIsToday &&
        workStatus
        === WORK_STATUS_PAUSED &&
        locationGranted &&
        hasLocation &&
        isNearJobForResume &&
        !locationLoading;

    return (
        <View style={styles.container}>
            <ScrollView
                showsVerticalScrollIndicator={
                    false
                }
                contentContainerStyle={
                    styles.scrollContent
                }
            >
                <BookingHeader
                    booking={booking}
                    jobId={jobId}
                />

                <View style={styles.card}>
                    <CustomerProfile
                        customer={
                            booking.customer
                        }
                        onCall={
                            handleCallCustomer
                        }
                    />

                    <AccountSection
                        booking={booking}
                        onGetDirections={
                            handleGetDirections
                        }
                    />

                    <ScheduleSection
                        booking={booking}
                    />

                    <ServiceSection
                        booking={booking}
                    />

                    <ClockSection
                        booking={booking}
                        completed={completed}
                        hasStarted={
                            hasStarted
                        }
                    />

                    <NotesSection
                        notes={booking.notes}
                    />

                    {locationError ? (
                        <AppText
                            style={
                                styles.errorText
                            }
                        >
                            {locationError}
                        </AppText>
                    ) : null}

                    <JobActionSection
                        completed={completed}
                        jobIsToday={jobIsToday}
                        workStatus={workStatus}
                        locationLoading={locationLoading}
                        isNearJobForStart={isNearJobForStart}
                        isNearJobForResume={isNearJobForResume}
                        canStartJob={canStartJob}
                        canResumeJob={canResumeJob}
                        clockAction={clockAction}
                        onStartJob={handleStartJob}
                        onPauseJob={handlePauseJob}
                        onResumeJob={handleResumeJob}
                        onFinishJob={() =>
                            setShowFinishModal(true)
                        }
                    />
                </View>
            </ScrollView>

            <JobMediaActions
                jobId={jobId}
                media={booking.media}
                onReviewMedia={(
                    mediaList
                ) =>
                    navigation.navigate(
                        'JobMediaReview',
                        {
                            media: mediaList,
                        }
                    )
                }
            />
            <PauseJobModal
                visible={showPauseModal}
                loading={clockAction === 'pause'}
                onClose={() =>
                    setShowPauseModal(false)
                }
                onConfirm={handleConfirmPauseJob}
            />

            <FinishJobModal
                visible={showFinishModal}
                loading={clockAction === 'finish'}
                onClose={() =>
                    setShowFinishModal(false)
                }
                onConfirm={handleCompleteJob}
            />
        </View>
    );
};

export default BookingDetails;