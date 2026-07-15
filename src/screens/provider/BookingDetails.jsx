import React, {
    useState,
    useCallback,
    useEffect,
} from 'react';

import {
    View,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Alert,
    Linking,
    ActivityIndicator,
    Image, Text,
} from 'react-native';

import {
    Ionicons,
    Feather,
} from '@expo/vector-icons';

import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import {s} from 'react-native-size-matters';
import { showMessage } from 'react-native-flash-message';
import Modal from 'react-native-modal';
import {api} from '../../api/client';
import {AppActionSheet} from '../../components/modals';
import AppText from '../../components/texts/AppText';
import AppButton from '../../components/buttons/AppButton';
import {AppColors} from '../../styles/colors';

import {
    sharedPaddingHorizontal,
    sharedPaddingTop,
} from '../../styles/sharedStyles';

const displayValue = (value) => {
    if (
        value === null ||
        value === undefined ||
        value === ''
    ) {
        return '—';
    }

    if (
        typeof value === 'string' ||
        typeof value === 'number'
    ) {
        return String(value);
    }

    return '—';
};
const getTodayYMD = () => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(
        date.getMonth() + 1
    ).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const normalizeStatus = (status) => {
    return String(status || '').trim().toLowerCase();
};

const isCompletedStatus = (status) => {
    return [
        'completed',
        'done',
        'finished',
    ].includes(normalizeStatus(status));
};

const getRequestErrorMessage = (requestError, fallbackMessage) => {
    const errors = requestError?.errors;

    if (errors && typeof errors === 'object') {
        for (const messages of Object.values(errors)) {
            if (
                Array.isArray(messages) &&
                messages.length > 0
            ) {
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

const degreesToRadians = (degrees) => {
    return degrees * (Math.PI / 180);
};

const calculateDistanceMeters = (latitudeOne, longitudeOne, latitudeTwo, longitudeTwo) => {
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

    const c = 2 * Math.atan2(
        Math.sqrt(a),
        Math.sqrt(1 - a)
    );

    return earthRadius * c;
};

const BookingDetails = ({route}) => {
    const jobId = route.params?.jobId;

    const [booking, setBooking] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [clockAction, setClockAction] = useState(null);
    const [showFinishModal, setShowFinishModal] = useState(false);
    const [showMediaModal, setShowMediaModal] = useState(false);

    const [media, setMedia] = useState([]);
    const [providerLocation, setProviderLocation,] = useState(null);
    const [locationPermission, setLocationPermission,] = useState(null);
    const [locationLoading, setLocationLoading,] = useState(false);
    const [locationError, setLocationError,] = useState(null);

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
                const result = await api.providerJob({
                    jobId,
                    signal,
                });

                setBooking(result);
            } catch (requestError) {
                if (
                    requestError.code ===
                    'REQUEST_ABORTED'
                ) {
                    return;
                }

                console.error(
                    'Failed to fetch provider job:',
                    requestError.data ||
                    requestError.message
                );

                if (requestError.status === 401) {
                    setError(
                        'Your session has expired. Please log in again.'
                    );
                } else if (
                    requestError.status === 403
                ) {
                    setError(
                        'You are not assigned to this job.'
                    );
                } else if (
                    requestError.status === 404
                ) {
                    setError(
                        'This job could not be found.'
                    );
                } else {
                    setError(
                        requestError.message ||
                        'Unable to load the job.'
                    );
                }
            } finally {
                setLoading(false);
            }
        },
        [jobId]
    );

    useEffect(() => {
        const controller = new AbortController();

        fetchBooking(controller.signal);

        return () => {
            controller.abort();
        };
    }, [fetchBooking]);
    useEffect(() => {
        if (!booking) {
            return undefined;
        }

        const completed = isCompletedStatus(
            booking.status
        );

        const isToday =
            booking.schedule?.date === getTodayYMD();

        const hasStarted = Boolean(
            booking.clock?.started_at
        );

        if (completed || !isToday || hasStarted) {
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

                if (permission.status !== 'granted') {
                    setLocationError(
                        'Location permission is required to start this job.'
                    );

                    return;
                }

                const currentLocation =
                    await Location.getCurrentPositionAsync({
                        accuracy: Location.Accuracy.High,
                    });

                if (!mounted) {
                    return;
                }

                setProviderLocation(
                    currentLocation
                );

                locationSubscription =
                    await Location.watchPositionAsync(
                        {
                            accuracy:
                            Location.Accuracy.High,

                            distanceInterval: 10,

                            timeInterval: 5000,
                        },
                        (nextLocation) => {
                            if (mounted) {
                                setProviderLocation(
                                    nextLocation
                                );

                                setLocationError(null);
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

            if (locationSubscription) {
                locationSubscription.remove();
            }
        };
    }, [booking]);

    const pickFromGallery = async () => {
        setShowMediaModal(false);

        const permission =
            await ImagePicker
                .requestMediaLibraryPermissionsAsync();

        if (!permission.granted) {
            Alert.alert(
                'Permission required',
                'Please allow access to your photo library.'
            );

            return;
        }

        const result =
            await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                quality: 0.7,
            });

        if (!result.canceled) {
            const image = result.assets[0];

            setMedia((previous) => [
                ...previous,
                image,
            ]);

            if (api.uploadJobMedia) {
                await api.uploadJobMedia(
                    jobId,
                    image
                );
            }
        }
    };

    const takePhoto = async () => {
        setShowMediaModal(false);

        const permission =
            await ImagePicker
                .requestCameraPermissionsAsync();

        if (!permission.granted) {
            Alert.alert(
                'Permission required',
                'Please allow access to your camera.'
            );

            return;
        }

        const result =
            await ImagePicker.launchCameraAsync({
                mediaTypes: ['images'],
                quality: 0.7,
            });

        if (!result.canceled) {
            const image = result.assets[0];

            setMedia((previous) => [
                ...previous,
                image,
            ]);

            if (api.uploadJobMedia) {
                await api.uploadJobMedia(
                    jobId,
                    image
                );
            }
        }
    };

    const handleCallCustomer = async () => {
        const phone = booking?.customer?.phone;

        if (!phone) {
            Alert.alert(
                'Phone unavailable',
                'The customer does not have a phone number.'
            );

            return;
        }

        const phoneNumber = phone.replace(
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
    };

    const handleGetDirections = async () => {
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
            `https://www.google.com/maps/dir/?api=1` +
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
    };
    const handleStartJob = useCallback(async () => {
        if (
            !jobId ||
            clockAction ||
            !providerLocation
        ) {
            return;
        }

        const latitude =
            providerLocation.coords?.latitude;

        const longitude =
            providerLocation.coords?.longitude;

        const accuracy =
            providerLocation.coords?.accuracy;

        if (
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude)
        ) {
            showMessage({
                message:
                    'Your current location is unavailable.',
                type: 'danger',
            });

            return;
        }

        setClockAction('start');

        try {
            const result = await api.providerStartJob({
                jobId,
                latitude,
                longitude,
                accuracy:
                    Number.isFinite(accuracy)
                        ? accuracy
                        : null,
            });

            setBooking(result);

            showMessage({
                message:
                    'Job started: Your clock-in time and location have been recorded.',
                type: 'success',
            });
        } catch (requestError) {
            console.error(
                'Failed to start job:',
                requestError?.data ||
                requestError?.message ||
                requestError
            );

            showMessage({
                message: getRequestErrorMessage(
                    requestError,
                    'Unable to start this job.'
                ),
                type: 'danger',
            });
        } finally {
            setClockAction(null);
        }
    }, [
        jobId,
        clockAction,
        providerLocation,
    ]);
    const completeJob = useCallback(async () => {
        if (!jobId || clockAction) {
            return;
        }
        setShowFinishModal(false);
        setClockAction('finish');
        try {
            const result = await api.providerFinishJob({
                jobId,
            });

            setBooking(result);
            showMessage({
                message: 'Job completed: The completion time has been recorded.',
                type: 'success',
            });
        } catch (requestError) {
            console.error(
                'Failed to finish job:',
                requestError?.data ||
                requestError?.message ||
                requestError
            );
            showMessage({
                message: getRequestErrorMessage(
                    requestError,
                    'Unable to finish this job.'
                ),
                type: 'danger',
            });
        } finally {
            setClockAction(null);
        }
    }, [jobId, clockAction,]);

    const handleFinishJob = useCallback(() => {
        if (clockAction) {
            return;
        }
        setShowFinishModal(true);
    }, [clockAction]);

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" />

                <AppText style={styles.loadingText}>
                    Loading job details...
                </AppText>
            </View>
        );
    }

    if (error) {
        return (
            <View style={styles.errorContainer}>
                <AppText style={styles.errorText}>
                    {error}
                </AppText>

                <AppButton
                    title="Try Again"
                    onPress={() => fetchBooking()}
                    style={styles.retryButton}
                />
            </View>
        );
    }

    if (!booking) {
        return (
            <View style={styles.errorContainer}>
                <AppText style={styles.errorText}>
                    Job data is unavailable.
                </AppText>
            </View>
        );
    }

    const completed = isCompletedStatus(booking.status);
    const jobIsToday = booking.schedule?.date === getTodayYMD();
    const hasStarted = Boolean(booking.clock?.started_at);
    const hasCompleted = Boolean(booking.clock?.completed_at);
    const showClockSection = completed || hasStarted;
    const jobLatitude = Number(booking.location?.latitude);
    const jobLongitude = Number(booking.location?.longitude);
    const providerLatitude = Number(providerLocation?.coords?.latitude);
    const providerLongitude = Number(providerLocation?.coords?.longitude);
    const locationAccuracy = Number(providerLocation?.coords?.accuracy);
    const allowedDistance = Number(booking.location?.start_tolerance_meters || 150);
    const hasJobCoordinates = Number.isFinite(jobLatitude) && Number.isFinite(jobLongitude);
    const hasProviderCoordinates = Number.isFinite(providerLatitude) && Number.isFinite(providerLongitude);
    const distanceFromJob = hasJobCoordinates && hasProviderCoordinates
            ? calculateDistanceMeters(
                providerLatitude,
                providerLongitude,
                jobLatitude,
                jobLongitude
            ) : null;

    const isNearJob = distanceFromJob !== null && distanceFromJob <= allowedDistance;
    const canStartJob =
        !completed &&
        jobIsToday &&
        !hasStarted &&
        locationPermission === 'granted' &&
        isNearJob &&
        !locationLoading;

    return (
        <View style={styles.container}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={
                    styles.scrollContent
                }
            >
                <View style={styles.topArea}>
                    <View style={styles.bookingBadge}>
                        <AppText
                            variant="medium"
                            style={styles.badgeText}
                        >
                            Booking ID:
                        </AppText>

                        <AppText
                            variant="bold"
                            style={styles.badgeNumber}
                        >
                            {booking.booking_id ||
                                booking.job_id ||
                                booking.id ||
                                jobId}
                        </AppText>
                    </View>
                </View>

                <View
                    style={
                        styles.profileImageWrapper
                    }
                >
                    {booking.customer?.photo ? (
                        <Image
                            source={{
                                uri: booking.customer.photo,
                            }}
                            style={styles.profileImage}
                            resizeMode="cover"
                        />
                    ) : (
                        <Ionicons
                            name="person"
                            size={s(45)}
                            color="#3f5663"
                        />
                    )}
                </View>

                <View style={styles.card}>
                    <View style={styles.profileBlock}>
                        <AppText
                            variant="bold"
                            style={styles.customerName}
                        >
                            {displayValue(
                                booking.customer?.name
                            )}
                        </AppText>

                        {booking.customer?.phone ? (
                            <TouchableOpacity
                                style={styles.phoneRow}
                                onPress={
                                    handleCallCustomer
                                }
                                activeOpacity={0.7}
                            >
                                <Feather
                                    name="phone"
                                    size={s(18)}
                                    color={
                                        AppColors.medGray
                                    }
                                />

                                <AppText
                                    variant="medium"
                                    style={
                                        styles.phoneText
                                    }
                                >
                                    {
                                        booking.customer
                                            .phone
                                    }
                                </AppText>
                            </TouchableOpacity>
                        ) : null}
                    </View>

                    <SectionTitle
                        title="Account detail & summary"
                    />

                    <InfoRow
                        label="Name"
                        value={
                            booking.customer?.name
                        }
                    />

                    <InfoRow
                        label="Location"
                        value={
                            booking.location?.address
                        }
                        extra={
                            <TouchableOpacity
                                style={
                                    styles.directionButton
                                }
                                onPress={
                                    handleGetDirections
                                }
                                activeOpacity={0.8}
                            >
                                <AppText
                                    variant="bold"
                                    style={
                                        styles.directionText
                                    }
                                >
                                    Get Directions
                                </AppText>
                            </TouchableOpacity>
                        }
                    />

                    <InfoRow
                        label="Zipcode"
                        value={
                            booking.location?.postcode
                        }
                    />

                    <InfoRow
                        label="Phone no."
                        value={
                            booking.customer?.phone
                        }
                    />

                    <InfoRow
                        label="Email"
                        value={
                            booking.customer?.email
                        }
                    />

                    <Divider />

                    <SectionTitle
                        title="Schedule details"
                        showInfo
                    />

                    <InfoRow
                        label="Arrival time"
                        value={
                            booking.schedule
                                ?.formatted_datetime
                        }
                    />

                    <InfoRow
                        label="Timezone"
                        value={
                            booking.schedule?.timezone
                        }
                    />

                    <InfoRow
                        label="Assigned to"
                        value={
                            booking.assigned_to?.name
                        }
                        avatar
                    />

                    <Divider />

                    <SectionTitle
                        title="Type of service"
                    />

                    <InfoRow
                        label="Industry"
                        value="Cleaning Service"
                    />

                    <InfoRow
                        label="Service"
                        value={
                            booking.service?.name
                        }
                    />

                    <InfoRow
                        label="Frequency"
                        value={
                            booking.service?.frequency
                        }
                    />

                    <InfoRow
                        label="Length"
                        value={
                            booking.service?.length
                        }
                    />

                    <InfoRow
                        label="Session"
                        value={
                            booking.session_number &&
                            booking.number_of_session
                                ? `${booking.session_number} of ${booking.number_of_session}`
                                : null
                        }
                    />

                    {showClockSection ? (
                        <>
                            <Divider />
                            <SectionTitle title="Clock in log" />

                            <InfoRow
                                label="Clocked in"
                                value={
                                    booking.clock?.started_at
                                        ?.formatted_datetime
                                }
                            />

                            <InfoRow
                                label="Completed"
                                value={
                                    booking.clock?.completed_at
                                        ?.formatted_datetime
                                }
                            />

                            {completed ? (
                                <InfoRow
                                    label="Time reported"
                                    value={
                                        booking.clock?.reported_time
                                    }
                                />
                            ) : null}

                            <InfoRow
                                label="Status"
                                value={
                                    completed
                                        ? 'Completed'
                                        : hasStarted
                                            ? 'In progress'
                                            : 'Upcoming'
                                }
                            />
                        </>
                    ) : null}


                    {booking.notes ? (
                        <>
                            <Divider />

                            <SectionTitle title="Notes" />

                            <InfoRow
                                label="Notes"
                                value={booking.notes}
                            />
                        </>
                    ) : null}

                    {
                        !completed &&
                        jobIsToday &&
                        !hasStarted ? (
                            <>
                                <Divider />
                                <View style={styles.fixBox}>
                                    <AppButton
                                        title={
                                            locationLoading
                                                ? 'Checking Location'
                                                : isNearJob
                                                    ? 'Start Job'
                                                    : 'Too Far Away'
                                        }
                                        onPress={handleStartJob}
                                        loading={
                                            clockAction === 'start' ||
                                            locationLoading
                                        }
                                        disabled={
                                            Boolean(clockAction) ||
                                            !canStartJob
                                        }
                                        style={styles.clockButton}
                                        textStyle={styles.clockButtonText}
                                    />
                                </View>
                            </>

                        ) : null
                    }
                    {
                        !completed &&
                        jobIsToday &&
                        hasStarted &&
                        !hasCompleted ? (
                            <>
                                <Divider />
                                <View style={styles.fixBox}>
                                    <AppButton
                                        title="Finish Job"
                                        onPress={handleFinishJob}
                                        loading={clockAction === 'finish'}
                                        disabled={Boolean(clockAction)}
                                        style={styles.clockButton}
                                        textStyle={styles.clockButtonText}
                                    />
                                </View>
                            </>

                        ) : null
                    }

                </View>
            </ScrollView>

            <TouchableOpacity
                style={styles.mediaButton}
                onPress={() =>
                    setShowMediaModal(true)
                }
                activeOpacity={0.8}
            >
                <Feather
                    name="camera"
                    size={s(24)}
                    color="#A7ADB3"
                />

                <AppText
                    variant="bold"
                    style={styles.mediaText}
                >
                    Job Media
                </AppText>
            </TouchableOpacity>

            <AppActionSheet
                visible={showMediaModal}
                title="Job Media"
                onClose={() =>
                    setShowMediaModal(false)
                }
                actions={[
                    {
                        title: 'Take Photo',
                        icon: (
                            <Feather
                                name="camera"
                                size={22}
                                color={
                                    AppColors.primary
                                }
                            />
                        ),
                        onPress: takePhoto,
                    },
                    {
                        title:
                            'Choose from Gallery',
                        icon: (
                            <Feather
                                name="image"
                                size={22}
                                color={
                                    AppColors.primary
                                }
                            />
                        ),
                        onPress: pickFromGallery,
                    },
                ]}
            />
            <Modal
                isVisible={showFinishModal}
                onBackdropPress={() => {
                    if (!clockAction) {
                        setShowFinishModal(false);
                    }
                }}
                onBackButtonPress={() => {
                    if (!clockAction) {
                        setShowFinishModal(false);
                    }
                }}
                useNativeDriver
                hideModalContentWhileAnimating
            >
                <View style={styles.finishModal}>
                    <View style={styles.finishModalIcon}>
                        <Ionicons
                            name="checkmark-circle-outline"
                            size={s(42)}
                            color={AppColors.primary}
                        />
                    </View>

                    <AppText
                        variant="bold"
                        style={styles.finishModalTitle}
                    >
                        Finish job?
                    </AppText>

                    <AppText
                        variant="medium"
                        style={styles.finishModalMessage}
                    >
                        Are you sure you have completed this job?
                        Your completion time will be recorded.
                    </AppText>

                    <View style={styles.finishModalActions}>
                        <AppButton
                            title="Cancel"
                            onPress={() =>
                                setShowFinishModal(false)
                            }
                            disabled={Boolean(clockAction)}
                            outline
                            fullWidth={false}
                            style={styles.finishModalButton}
                            textStyle={
                                styles.finishModalButtonText
                            }
                        />

                        <AppButton
                            title="Finish Job"
                            onPress={completeJob}
                            loading={clockAction === 'finish'}
                            disabled={
                                Boolean(clockAction) &&
                                clockAction !== 'finish'
                            }
                            fullWidth={false}
                            style={styles.finishModalButton}
                            textStyle={
                                styles.finishModalButtonText
                            }
                        />
                    </View>
                </View>
            </Modal>
        </View>
    );
};

const SectionTitle = ({
                          title,
                          showInfo,
                      }) => (
    <View style={styles.sectionTitleRow}>
        <AppText
            variant="bold"
            style={styles.sectionTitle}
        >
            {title}
        </AppText>

        {showInfo ? (
            <Ionicons
                name="information-circle-outline"
                size={s(20)}
                color="#E28468"
                style={{
                    marginLeft: s(8),
                }}
            />
        ) : null}
    </View>
);

const Divider = () => (
    <View style={styles.divider} />
);

const InfoRow = ({
                     label,
                     value,
                     extra,
                     avatar,
                 }) => (
    <View style={styles.infoRow}>
        <AppText
            variant="bold"
            style={styles.infoLabel}
        >
            {label}
        </AppText>
        <View style={styles.infoValueWrapper}>
            {avatar ? (
                <View style={styles.assignedRow}>
                    <AppText
                        variant="bold"
                        style={styles.infoValue}
                    >
                        {displayValue(value)}
                    </AppText>
                </View>
            ) : (
                <AppText
                    variant="medium"
                    style={styles.infoValue}
                >
                    {displayValue(value)}
                </AppText>
            )}

            {extra}
        </View>

    </View>
);
const InfoRowTwo = ({
                     label,
                     value,
                     extra,
                     avatar,
                 }) => (
    <View style={styles.infoRow}>
        <AppText
            variant="bold"
            style={styles.infoLabel}
        >
            {label}
        </AppText>
        <View style={styles.infoValueWrapper}>
            {
                extra ? (
                    <>
                        {extra}
                    </>
                ) : (
                    <>
                        {avatar ? (
                            <View style={styles.assignedRow}>
                                <AppText
                                    variant="bold"
                                    style={styles.infoValue}
                                >
                                    {displayValue(value)}
                                </AppText>
                            </View>
                        ) : (
                            <AppText
                                variant="medium"
                                style={styles.infoValue}
                            >
                                {displayValue(value)}
                            </AppText>
                        )}
                    </>
                )
            }
        </View>

    </View>
);

export default BookingDetails;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: AppColors.lightGray,
    },

    scrollContent: {
        paddingTop: sharedPaddingTop,
        paddingBottom: s(90),
    },

    topArea: {
        height: s(54),
        paddingHorizontal: s(10),
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },

    bookingBadge: {
        backgroundColor: AppColors.white,
        borderRadius: s(6),
        paddingHorizontal: s(4),
        paddingVertical: s(4),
        flexDirection: 'row',
        alignItems: 'center',
    },

    badgeText: {
        fontSize: s(13),
        color: '#5D6870',
    },

    badgeNumber: {
        fontSize: s(13),
        color: AppColors.primary,
        marginLeft: s(3),
    },

    profileImageWrapper: {
        width: s(80),
        height: s(80),
        borderRadius: s(48),
        backgroundColor: '#EAF0F5',
        borderWidth: s(6),
        borderColor: AppColors.white,
        alignItems: 'center',
        justifyContent: 'center',
        alignSelf: 'center',
        marginTop: -s(58),
        zIndex: 2,
        overflow: 'hidden',
    },

    profileImage: {
        width: '100%',
        height: '100%',
        borderRadius: s(40),
    },

    card: {
        backgroundColor: AppColors.white,
        borderTopLeftRadius: s(42),
        borderTopRightRadius: s(42),
        marginTop: -s(40),
        paddingHorizontal: sharedPaddingHorizontal,
        paddingTop: s(42),
        paddingBottom: s(20),
        minHeight: s(700),
    },

    profileBlock: {
        alignItems: 'center',
        marginBottom: s(14),
    },

    customerName: {
        fontSize: s(15),
        color: '#102A43',
        marginBottom: s(12),
    },

    phoneRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(10),
    },

    phoneText: {
        fontSize: s(14),
        color: AppColors.medGray,
    },

    sectionTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: s(16),
    },

    sectionTitle: {
        fontSize: s(16),
        color: AppColors.second,
    },

    infoRow: {
        flexDirection: 'row',
        marginBottom: s(10),
    },

    infoLabel: {
        width: '40%',
        fontSize: s(16),
        color: AppColors.black,
    },

    infoValueWrapper: {
        flex: 1,
    },

    infoValue: {
        fontSize: s(15),
        color: AppColors.medGray,
        lineHeight: s(20),
    },

    directionButton: {
        backgroundColor: AppColors.third,
        borderRadius: s(6),
        paddingVertical: s(8),
        marginTop: s(5),
        alignItems: 'center',
        justifyContent: 'center',
    },

    directionText: {
        fontSize: s(15),
        color: AppColors.white,
    },

    divider: {
        height: 1,
        backgroundColor: '#E1E4E8',
        marginVertical: s(10),
    },

    assignedRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(14),
    },

    mediaButton: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: s(90),
        backgroundColor: AppColors.white,
        borderTopWidth: 1,
        borderTopColor: '#EEF0F2',
        alignItems: 'center',
        justifyContent: 'center',
        paddingBottom: s(36),
    },

    mediaText: {
        fontSize: s(13),
        color: '#A7ADB3',
    },

    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: AppColors.lightGray,
    },

    loadingText: {
        marginTop: s(12),
        color: AppColors.medGray,
    },

    errorContainer: {
        flex: 1,
        paddingHorizontal: sharedPaddingHorizontal,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: AppColors.lightGray,
        rowGap: s(14),
    },

    errorText: {
        textAlign: 'center',
        color: AppColors.second,
    },

    retryButton: {
        borderRadius: s(6),
        backgroundColor: AppColors.primary,
    },
    fixBox:{
        paddingHorizontal: s(10)
    },
    clockButton: {
        height: s(40),
        borderRadius: s(7),
        alignSelf: 'flex-start',
    },

    clockButtonText: {
        fontSize: s(13),
    },

    finishModal: {
        backgroundColor: AppColors.white,
        borderRadius: s(16),
        paddingHorizontal: s(20),
        paddingVertical: s(22),
        alignItems: 'center',
    },

    finishModalIcon: {
        width: s(62),
        height: s(62),
        borderRadius: s(31),
        backgroundColor: AppColors.lightGray,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: s(14),
    },

    finishModalTitle: {
        fontSize: s(18),
        color: AppColors.second,
        textAlign: 'center',
    },

    finishModalMessage: {
        marginTop: s(9),
        fontSize: s(14),
        lineHeight: s(20),
        color: AppColors.medGray,
        textAlign: 'center',
    },

    finishModalActions: {
        width: '100%',
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: s(10),
        marginTop: s(22),
    },

    finishModalButton: {
        flex: 1,
        height: s(40),
        paddingHorizontal: s(8),
        borderRadius: s(8),
    },

    finishModalButtonText: {
        fontSize: s(13),
    },
});