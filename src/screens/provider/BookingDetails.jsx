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
import BookingInsightAction from "../../components/bookingDetails/BookingInsightAction";

const WORK_STATUS_NOT_STARTED = 'not-started';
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

    const {
        locationLoading,
        locationError,
        isNearJobForStart,
        isNearJobForResume,
        workStatus,
        isTeamJob,
        isLeader,
        canManageJob,
        getCurrentProviderLocation,
    } = useProviderJobLocation(booking);

    const getLocationForJobAction =
        useCallback(async () => {
            try {
                return await getCurrentProviderLocation();
            } catch (locationRequestError) {
                showMessage({
                    message:
                        locationRequestError?.message ||
                        'Unable to determine your current location.',
                    type: 'danger',
                });

                return null;
            }
        }, [getCurrentProviderLocation]);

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

            const url = `tel:${phoneNumber}`;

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

    const showLeaderOnlyMessage =
        useCallback((action) => {
            showMessage({
                message:
                    `Only the team leader can ${action} this job.`,
                type: 'danger',
            });
        }, []);

    const handleStartJob =
        useCallback(async () => {
            if (!canManageJob) {
                showLeaderOnlyMessage('start');
                return;
            }

            const providerLocation =
                await getLocationForJobAction();

            if (!providerLocation) {
                return;
            }

            await startJob(providerLocation);
        }, [
            canManageJob,
            getLocationForJobAction,
            startJob,
            showLeaderOnlyMessage,
        ]);

    const handlePauseJob =
        useCallback(() => {
            if (!canManageJob) {
                showLeaderOnlyMessage('pause');
                return;
            }

            setShowPauseModal(true);
        }, [
            canManageJob,
            showLeaderOnlyMessage,
        ]);

    const handleConfirmPauseJob =
        useCallback(async () => {
            if (!canManageJob) {
                setShowPauseModal(false);
                showLeaderOnlyMessage('pause');
                return;
            }

            const pausedSuccessfully =
                await pauseJob();

            if (pausedSuccessfully) {
                setShowPauseModal(false);
            }
        }, [
            canManageJob,
            pauseJob,
            showLeaderOnlyMessage,
        ]);

    const handleResumeJob =
        useCallback(async () => {
            if (!canManageJob) {
                showLeaderOnlyMessage('resume');
                return;
            }

            const providerLocation =
                await getLocationForJobAction();

            if (!providerLocation) {
                return;
            }

            await resumeJob(providerLocation);
        }, [
            canManageJob,
            getLocationForJobAction,
            resumeJob,
            showLeaderOnlyMessage,
        ]);

    const handleOpenFinishModal =
        useCallback(() => {
            if (!canManageJob) {
                showLeaderOnlyMessage('finish');
                return;
            }

            setShowFinishModal(true);
        }, [
            canManageJob,
            showLeaderOnlyMessage,
        ]);

    const handleCompleteJob =
        useCallback(async () => {
            if (!canManageJob) {
                setShowFinishModal(false);
                showLeaderOnlyMessage('finish');
                return;
            }

            const providerLocation =
                await getLocationForJobAction();

            if (!providerLocation) {
                return;
            }

            const completedSuccessfully =
                await finishJob(
                    providerLocation
                );

            if (completedSuccessfully) {
                setShowFinishModal(false);
            }
        }, [
            canManageJob,
            finishJob,
            getLocationForJobAction,
            showLeaderOnlyMessage,
        ]);

    const handleMediaUploaded =
        useCallback(
            (uploadedMedia) => {
                if (!uploadedMedia?.id) {
                    return;
                }

                updateBooking(
                    (currentBooking) => {
                        if (!currentBooking) {
                            return currentBooking;
                        }

                        const currentMedia =
                            Array.isArray(
                                currentBooking.media
                            )
                                ? currentBooking.media
                                : [];

                        const alreadyExists =
                            currentMedia.some(
                                (mediaItem) =>
                                    String(
                                        mediaItem.id
                                    ) ===
                                    String(
                                        uploadedMedia.id
                                    )
                            );

                        if (alreadyExists) {
                            return currentBooking;
                        }

                        return {
                            ...currentBooking,

                            media: [
                                uploadedMedia,
                                ...currentMedia,
                            ],
                        };
                    }
                );
            },
            [updateBooking]
        );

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
                        void fetchBooking()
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
        workStatus ===
        WORK_STATUS_COMPLETED;

    const reviewSimulation = booking.release_demo === true && booking.review_simulation === true;
    const jobIsToday = reviewSimulation ||
        booking.schedule?.date ===
        getTodayYMD();

    const hasStarted =
        Boolean(
            booking.clock?.started_at
        );

    const canStartJob =
        canManageJob &&
        booking.clock?.can_start === true &&
        !completed &&
        jobIsToday &&
        workStatus ===
        WORK_STATUS_NOT_STARTED &&
        isNearJobForStart &&
        !locationLoading;

    const canPauseJob =
        canManageJob &&
        booking.clock?.can_pause === true &&
        !completed &&
        jobIsToday;

    const canResumeJob =
        canManageJob &&
        booking.clock?.can_resume === true &&
        !completed &&
        jobIsToday &&
        workStatus ===
        WORK_STATUS_PAUSED &&
        isNearJobForResume &&
        !locationLoading;

    const canFinishJob =
        canManageJob &&
        booking.clock?.can_finish === true &&
        !completed &&
        jobIsToday &&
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
                    {booking.release_demo === true && (
                        <View style={styles.jobPermissionBox}>
                            <AppText variant="medium" style={styles.jobPermissionText}>
                                {reviewSimulation
                                    ? 'Demo job: date and location are simulated. No real service or payment.'
                                    : 'Test job: real GPS and scheduled date required. No real service or payment.'}
                            </AppText>
                        </View>
                    )}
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
                        canManageJob={canManageJob}
                        isTeamJob={isTeamJob}
                        isLeader={isLeader}
                        locationLoading={locationLoading}
                        canStartJob={canStartJob}
                        canPauseJob={canPauseJob}
                        canResumeJob={canResumeJob}
                        canFinishJob={canFinishJob}
                        clockAction={clockAction}
                        onStartJob={handleStartJob}
                        onPauseJob={handlePauseJob}
                        onResumeJob={handleResumeJob}
                        onFinishJob={handleOpenFinishModal}
                    />
                </View>
            </ScrollView>

            <View
                style={styles.buttonCard}
            >

                <BookingInsightAction
                    jobId={jobId}
                    bookingInsight={
                        booking.bookingInsight
                    }
                />

                <JobMediaActions
                    jobId={jobId}
                    media={booking.media}
                    onUploaded={
                        handleMediaUploaded
                    }
                    onReviewMedia={(mediaList)=>
                        navigation.navigate(
                            'JobMediaReview',
                            {
                                media:mediaList,
                                jobId,
                            }
                        )
                    }
                />

            </View>

            <PauseJobModal
                reviewSimulation={reviewSimulation}
                visible={showPauseModal}
                loading={
                    clockAction === 'pause'
                }
                onClose={() =>
                    setShowPauseModal(false)
                }
                onConfirm={
                    handleConfirmPauseJob
                }
            />

            <FinishJobModal
                visible={showFinishModal}
                loading={
                    clockAction === 'finish'
                }
                onClose={() =>
                    setShowFinishModal(false)
                }
                onConfirm={
                    handleCompleteJob
                }
            />
        </View>
    );
};

export default BookingDetails;