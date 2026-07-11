import React, {useState} from 'react';
import {
    View,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Alert,
    Linking
} from 'react-native';
import {Ionicons, Feather} from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import {s} from 'react-native-size-matters';
import {api} from '../../api/client';

import {AppActionSheet} from '../../components/modals';
import AppText from '../../components/texts/AppText';
import {AppColors} from '../../styles/colors';
import { sharedPaddingHorizontal, sharedPaddingTop} from "../../styles/sharedStyles";

const dummyBooking = {
    bookingId: '2985',
    customerName: 'Micheal Husband',
    phone: '042-829-4442',
    location: '9/75-77 faunce street, west gosford, central coast, nsw, 2250',
    zipcode: '2250',
    arrivalTime: 'Wed, 07/08/2026 09:00',
    assignedTo: 'Nima Azimi',
    industry: 'Cleaning Service',
    service: 'Hourly service',
    frequency: 'Fortnightly',
    length: '2 Hrs',
    onTheWay: 'Wed, 07/08/2026\n09:00',
    clockedIn: 'Wed, 07/08/2026\n09:00',
    travelDistance: '0 mi',
    travelTime: '0 Min',
    timeReported: '2 Hrs 0 Min',
};

const BookingDetails = ({route}) => {
    const jobId = route.params?.jobId;
    const booking = dummyBooking;
    const [showMediaModal, setShowMediaModal] = useState(false);

    const [media, setMedia] = useState([]);

    const pickFromGallery = async () => {
        setShowMediaModal(false);

        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (!permission.granted) {
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            quality: 0.7,
        });

        if (!result.canceled) {
            const image = result.assets[0];
            setMedia(prev => [...prev, image]);
            await api.uploadJobMedia(jobId || booking.bookingId, image);
        }
    };

    const takePhoto = async () => {
        setShowMediaModal(false);

        const permission = await ImagePicker.requestCameraPermissionsAsync();

        if (!permission.granted) {
            return;
        }

        const result = await ImagePicker.launchCameraAsync({
            mediaTypes: ['images'],
            quality: 0.7,
        });

        if (!result.canceled) {
            const image = result.assets[0];
            setMedia(prev => [...prev, image]);
            await api.uploadJobMedia(jobId || booking.bookingId, image);
        }
    };

    const handleJobMedia = () => {
        setShowMediaModal(true);
    };
    const handleCallCustomer = async () => {
        const phoneNumber = booking.phone.replace(/[^0-9+]/g, '');

        const supported = await Linking.canOpenURL(`tel:${phoneNumber}`);

        if (!supported) {
            Alert.alert('Error', 'Phone calls are not supported on this device.');
            return;
        }

        Linking.openURL(`tel:${phoneNumber}`);
    };
    const handleGetDirections = async () => {
        const destination = encodeURIComponent(booking.location);
        const url = `https://www.google.com/maps/dir/?api=1&destination=${destination}&travelmode=driving`;

        const supported = await Linking.canOpenURL(url);

        if (!supported) {
            Alert.alert('Error', 'Unable to open Google Maps.');
            return;
        }

        Linking.openURL(url);
    };

    return (
        <View style={styles.container}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                <View style={styles.topArea}>
                    <View style={styles.bookingBadge}>
                        <AppText variant="medium" style={styles.badgeText}>
                            Booking id :
                        </AppText>
                        <AppText variant="bold" style={styles.badgeNumber}>
                            {jobId || booking.bookingId}
                        </AppText>
                    </View>

                </View>

                <View style={styles.profileImageWrapper}>
                    <Ionicons name="person" size={s(45)} color="#3f5663" />
                </View>

                <View style={styles.card}>
                    <View style={styles.profileBlock}>
                        <AppText variant="bold" style={styles.customerName}>
                            {booking.customerName}
                        </AppText>

                        <TouchableOpacity
                            style={styles.phoneRow}
                            onPress={handleCallCustomer}
                            activeOpacity={0.7}
                        >
                            <Feather
                                name="phone"
                                size={s(18)}
                                color={AppColors.medGray}
                            />

                            <AppText
                                variant="medium"
                                style={styles.phoneText}
                            >
                                {booking.phone}
                            </AppText>
                        </TouchableOpacity>
                    </View>

                    <SectionTitle title="Account detail & summary" />

                    <InfoRow label="Name" value={booking.customerName} />
                    <InfoRow
                        label="Location"
                        value={booking.location}
                        extra={
                            <TouchableOpacity
                                style={styles.directionButton}
                                onPress={handleGetDirections}
                                activeOpacity={0.8}
                            >
                                <AppText variant="bold" style={styles.directionText}>
                                    Get Directions
                                </AppText>
                            </TouchableOpacity>
                        }
                    />
                    <InfoRow label="Zipcode" value={booking.zipcode} />
                    <InfoRow label="Phone no." value={booking.phone} />

                    <Divider />

                    <SectionTitle title="Schedule details" showInfo />
                    <InfoRow label="Arrival time" value={booking.arrivalTime} />
                    <InfoRow
                        label="Assigned to"
                        value={booking.assignedTo}
                        avatar
                    />

                    <Divider />

                    <SectionTitle title="Type of service" />
                    <InfoRow label="Industry" value={booking.industry} />
                    <InfoRow label="Service" value={booking.service} />
                    <InfoRow label="Frequency" value={booking.frequency} />
                    <InfoRow label="Length" value={booking.length} />

                    <Divider />

                    <SectionTitle title="Clock in log" />
                    <InfoRow label="On the way" value={booking.onTheWay} />
                    <InfoRow label="Clocked in" value={booking.clockedIn} />
                    <InfoRow label="Travel distance" value={booking.travelDistance} />
                    <InfoRow label="Travel time" value={booking.travelTime} />
                    <InfoRow label="Time reported" value={booking.timeReported} />
                </View>
            </ScrollView>

            <TouchableOpacity
                style={styles.mediaButton}
                onPress={handleJobMedia}
                activeOpacity={0.8}
            >
                <Feather name="camera" size={s(24)} color="#A7ADB3" />
                <AppText variant="bold" style={styles.mediaText}>
                    Job Media
                </AppText>
            </TouchableOpacity>
            <AppActionSheet
                visible={showMediaModal}
                title="Job Media"
                onClose={() => setShowMediaModal(false)}
                actions={[
                    {
                        title: 'Take Photo',
                        icon: (
                            <Feather
                                name="camera"
                                size={22}
                                color={AppColors.primary}
                            />
                        ),
                        onPress: takePhoto,
                    },
                    {
                        title: 'Choose from Gallery',
                        icon: (
                            <Feather
                                name="image"
                                size={22}
                                color={AppColors.primary}
                            />
                        ),
                        onPress: pickFromGallery,
                    },
                ]}
            />
        </View>
    );
};

const SectionTitle = ({title, showInfo}) => (
    <View style={styles.sectionTitleRow}>
        <AppText variant="bold" style={styles.sectionTitle}>
            {title}
        </AppText>

        {showInfo && (
            <Ionicons
                name="information-circle-outline"
                size={s(20)}
                color="#E28468"
                style={{marginLeft: s(8)}}
            />
        )}
    </View>
);

const Divider = () => <View style={styles.divider} />;

const InfoRow = ({label, value, extra, avatar}) => (
    <View style={styles.infoRow}>
        <AppText variant="bold" style={styles.infoLabel}>
            {label}
        </AppText>

        <View style={styles.infoValueWrapper}>
            {avatar ? (
                <View style={styles.assignedRow}>
                    <AppText variant="bold" style={styles.infoValue}>
                        {value}
                    </AppText>
                </View>
            ) : (
                <AppText variant="medium" style={styles.infoValue}>
                    {value}
                </AppText>
            )}

            {extra}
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
    },

    viewJobButton: {
        backgroundColor: AppColors.primary,
        borderRadius: s(6),
        paddingHorizontal: s(18),
        paddingVertical: s(12),
    },

    viewJobText: {
        color: AppColors.white,
        fontSize: s(14),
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
    },

    card: {
        backgroundColor: AppColors.white,
        borderTopLeftRadius: s(42),
        borderTopRightRadius: s(42),
        marginTop: -s(40),
        paddingHorizontal: sharedPaddingHorizontal,
        paddingTop: s(42),
        paddingBottom: s(1),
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

    smallAvatar: {
        width: s(46),
        height: s(46),
        borderRadius: s(23),
        backgroundColor: '#EAF0F5',
        alignItems: 'center',
        justifyContent: 'center',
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
        marginTop: s(0),
        fontSize: s(13),
        color: '#A7ADB3',
    },
});