import {useActiveScreenEffect} from '../../hooks/useActiveScreenEffect';
import React, {
    useCallback,
    useState,
} from 'react';
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    View,
} from 'react-native';
import {s} from 'react-native-size-matters';

import {customerApi} from '../../api';
import AppText from '../../components/texts/AppText';
import AppButton from '../../components/buttons/AppButton';
import {
    DetailRow,
    ParameterRows,
    ProviderCard,
    SectionCard,
    StatusBadge,
} from '../../components/customer/CustomerDetailParts';
import {styles,} from '../../styles/customerServiceStyles';
import {AppColors} from '../../styles/colors';
import {
    sharedPaddingBottom,
    sharedPaddingHorizontal,
    sharedPaddingTop,
} from '../../styles/sharedStyles';

const CustomerBookingDetails = ({route}) => {
    const bookingId = route?.params?.bookingId;
    const initialItem = route?.params?.initialItem ?? null;

    const [booking, setBooking] = useState(initialItem);
    const [loading, setLoading] = useState(!initialItem);
    const [error, setError] = useState(null);

    const fetchBooking = useCallback(async (signal) => {
        if (!bookingId) {
            setError('Booking ID is missing.');
            setLoading(false);
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const result = await customerApi.booking({
                bookingId,
                signal,
            });

            if (!signal?.aborted) setBooking(result?.booking ?? result);
        } catch (requestError) {
            if (
                requestError?.code === 'REQUEST_ABORTED' ||
                requestError?.name === 'AbortError'
            ) {
                return;
            }

            setError(
                requestError?.message ||
                'Unable to load booking details.'
            );
        } finally {
            if (!signal?.aborted) setLoading(false);
        }
    }, [bookingId]);

    useActiveScreenEffect(
        useCallback(() => {
            const controller = new AbortController();
            void fetchBooking(controller.signal);
            return () => controller.abort();
        }, [fetchBooking])
    );

    if (loading && !booking) {
        return (
            <View style={styles.centered}>
                <ActivityIndicator size="large" color={AppColors.primary} />
            </View>
        );
    }

    if (error && !booking) {
        return (
            <View style={styles.centered}>
                <AppText variant="medium" style={styles.errorText}>
                    {error}
                </AppText>
                <AppButton title="Try Again" onPress={() => fetchBooking()} />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={
                    styles.box
                }
            >
                <View>
                    <View style={styles.headerRow}>
                        <View style={styles.headerTextWrap}>
                            <AppText variant="bold" style={styles.title}>
                                Cleaning Service
                            </AppText>
                        </View>

                        <StatusBadge
                            status={booking?.status}
                            label={booking?.status_label || 'Awaiting assignment'}
                        />
                    </View>
                    <View style={styles.headerRow}>
                        <AppText variant="medium" style={styles.reference}>
                            {booking?.reference_number
                                ? `Reference: ${booking.reference_number}`
                                : ` `}
                        </AppText>

                    </View>
                </View>


                <SectionCard title="Booking">
                    <DetailRow label="Service" value={booking?.service} />
                    <DetailRow label="Frequency" value={booking?.frequency} />
                    <DetailRow label="Address" value={booking?.address} />
                    <DetailRow label="Apartment" value={booking?.apartment_number} />
                    <DetailRow label="Date & time" value={booking?.service_date}/>
                    <DetailRow label="Length" value={booking?.booking_length || booking?.job_length} />
                    <DetailRow label="Sessions" value={booking?.number_of_session} />
                </SectionCard>
                {booking?.parameters && Object.keys(booking.parameters).length > 0 ? (
                    <View>
                        <View style={styles.divider}></View>
                        <SectionCard title="Service details">
                            <ParameterRows parameters={booking.parameters} />
                        </SectionCard>
                    </View>

                ) : null}
                <View style={styles.divider}></View>
                <SectionCard title="Payment">
                    <DetailRow label="Payment type" value={booking?.payment_type} />
                    <DetailRow
                        label="Total"
                        value={booking?.total_price !== null && booking?.total_price !== undefined
                            ? `$${Number(booking.total_price).toFixed(2)}`
                            : null}
                    />
                </SectionCard>
                <View style={styles.divider}></View>
                <SectionCard title="Cleaner">
                    <ProviderCard provider={null} />
                </SectionCard>

                {booking?.notes ? (
                    <View>
                        <View style={styles.divider}></View>
                        <SectionCard title="Notes">
                            <AppText variant="medium" style={styles.notes}>
                                {booking.notes}
                            </AppText>
                        </SectionCard>
                    </View>
                ) : null}
            </ScrollView>
        </View>

    );
};

export default CustomerBookingDetails;
