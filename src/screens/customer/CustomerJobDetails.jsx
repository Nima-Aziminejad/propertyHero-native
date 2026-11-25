import {useActiveScreenEffect} from '../../hooks/useActiveScreenEffect';
import React, {
    useCallback,
    useMemo,
    useState,
} from 'react';
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    View,
} from 'react-native';
import {
    useNavigation,
} from '@react-navigation/native';
import {s} from 'react-native-size-matters';

import {customerApi} from '../../api';
import AppText from '../../components/texts/AppText';
import AppButton from '../../components/buttons/AppButton';
import {
    DetailRow, ExtraRows,
    ParameterRows,
    ProviderCard,
    SectionCard,
    StatusBadge,
    ReviewCard
} from '../../components/customer/CustomerDetailParts';
import {styles,} from '../../styles/customerServiceStyles';
import {AppColors} from '../../styles/colors';

const CustomerJobDetails = ({route}) => {
    const navigation = useNavigation();
    const jobId = route?.params?.jobId;
    const initialItem = route?.params?.initialItem ?? null;

    const [job, setJob] = useState(initialItem);
    const [loading, setLoading] = useState(!initialItem);
    const [error, setError] = useState(null);

    const fetchJob = useCallback(async (signal) => {
        if (!jobId) {
            setError('Job ID is missing.');
            setLoading(false);
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const result = await customerApi.job({
                jobId,
                signal,
            });
            if (!signal?.aborted) setJob(result?.job ?? result);
        } catch (requestError) {
            if (
                requestError?.code === 'REQUEST_ABORTED' ||
                requestError?.name === 'AbortError'
            ) {
                return;
            }

            setError(
                requestError?.message ||
                'Unable to load service job details.'
            );
        } finally {
            if (!signal?.aborted) setLoading(false);
        }
    }, [jobId]);

    useActiveScreenEffect(
        useCallback(() => {
            const controller = new AbortController();
            void fetchJob(controller.signal);
            return () => controller.abort();
        }, [fetchJob])
    );

    const canReview = useMemo(() => {
        if (typeof job?.can_review === 'boolean') {
            return job.can_review;
        }

        const status = String(job?.status || '').toLowerCase();
        return status === 'completed' && Boolean(job?.provider) && !job?.review;
    }, [job]);

    const hasReview = Boolean(job?.review || job?.has_review);
    const media = useMemo(() =>
            Array.isArray(job?.media) ? job.media.filter(
                (item) => item?.url && String(item?.mime_type || '').toLowerCase().startsWith('image/')) : [],
        [job?.media]
    );
    const hasMedia = media.length > 0;

    const handleReview = useCallback(() => {
        navigation.navigate('JobComment', {
            jobId,
            provider: job?.provider ?? null,
            existingReview: job?.review ?? null,
        });
    }, [navigation, jobId, job]);
    const canReportIssue = Boolean(job?.can_report_issue);
    const handleSupport = useCallback(() => {
        navigation.navigate('CustomerJobTickets', {
            jobId: job?.job_id ?? jobId,
            job
        });
    }, [navigation, jobId, job]);
    const handleViewPhotos = useCallback(() => {
        navigation.navigate('CustomerJobMediaReview', {media, jobId,});
    }, [navigation, media, jobId,]);

    if (loading && !job) {
        return (
            <View style={styles.centered}>
                <ActivityIndicator size="large" color={AppColors.primary} />
            </View>
        );
    }

    if (error && !job) {
        return (
            <View style={styles.centered}>
                <AppText variant="medium" style={styles.errorText}>
                    {error}
                </AppText>
                <AppButton title="Try Again" onPress={() => fetchJob()} />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.boxJob}
            >
                <View style={[styles.fistSection, styles.generalPadding]}>
                    <View style={styles.headerRow}>
                        <View style={styles.headerTextWrap}>
                            <AppText variant="bold" style={styles.titleOne}>
                                Cleaning Service
                            </AppText>

                        </View>

                        <StatusBadge
                            status={job?.status}
                            label={job?.status_label}
                        />
                    </View>
                    <View style={styles.headerRow}>
                        <AppText variant="medium" style={styles.reference}>
                            {job?.reference_number
                                ? `Reference: ${job.reference_number}`
                                : ` `}
                        </AppText>
                        {
                            job?.id && (
                                <AppText variant="medium" style={styles.reference}>
                                    Job Id: {job.id}
                                </AppText>
                            )
                        }
                    </View>
                    <View style={styles.threeRows}>
                        <View style={styles.boxContainer}>
                            <AppText variant="medium" style={styles.boxLabel}>
                                Date
                            </AppText>
                            <AppText variant="medium" style={styles.boxValue}>
                                {String(job?.short_date)}
                            </AppText>
                        </View>
                        <View style={styles.boxContainer}>
                            <AppText variant="medium" style={styles.boxLabel}>
                                Time
                            </AppText>
                            <AppText variant="medium" style={styles.boxValue}>
                                {String(job?.short_time)}
                            </AppText>
                        </View>
                        <View style={styles.boxContainer}>
                            <AppText variant="medium" style={styles.boxLabel}>
                                Length
                            </AppText>
                            <AppText variant="medium" style={styles.boxValue}>
                                {String(job?.job_length || job?.booking_length)}
                            </AppText>
                        </View>
                    </View>
                </View>
                <View style={styles.secondSection}>
                    <SectionCard title="Service visit">
                        <DetailRow label="Service" value={job?.service} />
                        <DetailRow label="Frequency" value={job?.frequency} />
                        <DetailRow label="Address" value={job?.address} />
                        <DetailRow label="Apartment" value={job?.apartment_number} />
                        <DetailRow
                            label="Session"
                            value={job?.session_number
                                ? `${job.session_number}${job?.number_of_session ? ` of ${job.number_of_session}` : ''}`
                                : null}
                        />
                    </SectionCard>
                    {job?.parameters && Object.keys(job.parameters).length > 0 ? (
                        <View>
                            <SectionCard title="Service details">
                                <ParameterRows parameters={job.parameters} />
                                {
                                    job?.extras && Object.keys(job.extras).length > 0 && (
                                        <ExtraRows parameters={job.extras} />
                                    )
                                }
                            </SectionCard>
                        </View>

                    ) : null}

                    <SectionCard title="Payment">
                        <DetailRow label="Payment type" value={job?.payment_type} />
                        <DetailRow
                            label="Total"
                            value={job?.total_price !== null && job?.total_price !== undefined
                                ? `$${Number(job.total_price).toFixed(2)}`
                                : null}
                        />
                    </SectionCard>


                    <SectionCard title="Cleaner">
                        <ProviderCard provider={job?.provider} />
                        {canReview ? (
                            <AppButton
                                title="Rate Your Cleaner"
                                onPress={handleReview}
                                style={styles.reviewButton}
                                textStyle={[styles.actionTextStyle, styles.reviewTextButton]}
                            />
                        ) : null}
                        {hasReview ? (
                            <View>
                                <ReviewCard
                                    rating={job?.review?.rating}
                                    comment={job?.review?.comment}
                                />
                            </View>

                        ) : null}
                    </SectionCard>
                    {
                        hasMedia ? (
                            <SectionCard title="Cleaner's photo">
                                <AppText style={styles.notes}>Taken by your cleaner during service.</AppText>
                                <AppButton
                                    title={`View Photos (${media.length})`}
                                    onPress={handleViewPhotos}
                                    backgroundColor={AppColors.second}
                                    style={styles.photoButton}
                                    textStyle={[styles.actionTextStyle, canReview && styles.photoTextButton]}
                                />
                            </SectionCard>
                        ): null
                    }

                    {job?.notes ? (
                        <View>
                            <SectionCard title="Notes">
                                <AppText variant="medium" style={styles.notes}>
                                    {job.notes}
                                </AppText>
                            </SectionCard>
                        </View>
                    ) : null}
                    {canReportIssue && (
                        <View>
                            <SectionCard title="Job Support" backgroundColor={AppColors.primaryLight}>
                                <AppText style={styles.notes}>If you have a concern about this completed service, contact Property Hero directly.</AppText>
                                <AppButton style={styles.reviewButton} title={job?.support_ticket_count ? `Support Tickets (${job.support_ticket_count})` : 'Report an Issue'}
                                           onPress={handleSupport} />
                            </SectionCard>
                        </View>
                    )}
                </View>

            </ScrollView>
        </View>

    );
};

export default CustomerJobDetails;


