import React from 'react';
import {
    Image,
    TouchableOpacity,
    View,
} from 'react-native';
import {Feather, Ionicons} from '@expo/vector-icons';
import {s} from 'react-native-size-matters';
import AppText from '../texts/AppText';
import {AppColors} from '../../styles/colors';
import {displayValue} from '../../utils/providerJobUtils';
import {styles} from '../../styles/bookingDetailsStyles';

export const Divider = React.memo(() => (
    <View style={styles.divider} />
));

export const SectionTitle = React.memo(({title, showInfo = false}) => (
    <View style={styles.sectionTitleRow}>
        <AppText variant="bold" style={styles.sectionTitle}>
            {title}
        </AppText>

        {showInfo ? (
            <Ionicons
                name="information-circle-outline"
                size={s(20)}
                color="#E28468"
                style={styles.sectionInfoIcon}
            />
        ) : null}
    </View>
));

export const InfoRow = React.memo(({
    label,
    value,
    extra = null,
    boldValue = false,
}) => (
    <View style={styles.infoRow}>
        <AppText variant="bold" style={styles.infoLabel}>
            {label}
        </AppText>

        <View style={styles.infoValueWrapper}>
            <AppText
                variant={boldValue ? 'bold' : 'medium'}
                style={styles.infoValue}
            >
                {displayValue(value)}
            </AppText>

            {extra}
        </View>
    </View>
));

export const BookingHeader = React.memo(({booking, jobId}) => (
    <>
        <View style={styles.topArea}>
            <View style={styles.bookingBadge}>
                <AppText variant="medium" style={styles.badgeText}>
                    Booking ID:
                </AppText>

                <AppText variant="bold" style={styles.badgeNumber}>
                    {booking.booking_id || booking.job_id || booking.id || jobId}
                </AppText>
            </View>
        </View>

        <View style={styles.profileImageWrapper}>
            {booking.customer?.photo ? (
                <Image
                    source={{uri: booking.customer.photo}}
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
    </>
));

export const CustomerProfile = React.memo(({customer, onCall}) => (
    <View style={styles.profileBlock}>
        <AppText variant="bold" style={styles.customerName}>
            {displayValue(customer?.name)}
        </AppText>

        {customer?.phone ? (
            <TouchableOpacity
                style={styles.phoneRow}
                onPress={onCall}
                activeOpacity={0.7}
            >
                <Feather
                    name="phone"
                    size={s(18)}
                    color={AppColors.medGray}
                />

                <AppText variant="medium" style={styles.phoneText}>
                    {customer.phone}
                </AppText>
            </TouchableOpacity>
        ) : null}
    </View>
));
