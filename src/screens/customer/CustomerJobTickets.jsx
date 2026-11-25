import {useActiveScreenEffect} from '../../hooks/useActiveScreenEffect';

import React, {useCallback, useState} from 'react';
import {
    ActivityIndicator,
    FlatList,
    Pressable,
    StyleSheet,
    View,
} from 'react-native';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import {s, vs} from 'react-native-size-matters';

import {customerApi} from '../../api';
import AppText from '../../components/texts/AppText';
import {AppColors} from '../../styles/colors';

const formatLabel = (value) => {
    return String(value || '')
        .replace(/_/g, ' ')
        .replace(/\b\w/g, char => char.toUpperCase());
};

function ReportIssueButton({onPress}) {
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel="Report an issue"
            onPress={onPress}
            style={({pressed}) => [
                styles.reportButton,
                pressed && styles.pressed,
            ]}
        >
            <MaterialCommunityIcons
                name="plus"
                size={s(19)}
                color={AppColors.white}
            />

            <AppText
                variant="bold"
                style={styles.reportButtonText}
            >
                Report an issue
            </AppText>
        </Pressable>
    );
}

function JobSummary({jobId, job}) {
    const serviceName =
        typeof job?.service === 'string'
            ? job.service
            : job?.service?.name || 'Cleaning Service';

    const dateTime = [
        job?.short_date,
        job?.short_time,
    ].filter(Boolean).join(', ');

    const statusLabel =
        job?.status_label ||
        (job?.status ? formatLabel(job.status) : '');

    const completed =
        String(job?.status || '').toLowerCase() === 'completed' ||
        statusLabel.toLowerCase() === 'completed';

    return (
        <View style={styles.jobHeader}>
            <View style={styles.jobIcon}>
                <MaterialCommunityIcons
                    name="home-outline"
                    size={s(19)}
                    color={AppColors.white}
                />
            </View>

            <View style={styles.jobHeaderContent}>
                <AppText
                    variant="bold"
                    numberOfLines={1}
                    style={styles.jobTitle}
                >
                    {serviceName} · Job #{jobId}
                </AppText>

                {!!dateTime && (
                    <AppText style={styles.jobDate}>
                        {dateTime}
                    </AppText>
                )}
            </View>

            {!!statusLabel && (
                <View
                    style={[
                        styles.statusBadge,
                        !completed && styles.statusBadgeNeutral,
                    ]}
                >
                    <AppText
                        variant="bold"
                        style={[
                            styles.statusText,
                            !completed && styles.statusTextNeutral,
                        ]}
                    >
                        {statusLabel}
                    </AppText>
                </View>
            )}
        </View>
    );
}

function EmptyTickets({onReport}) {
    return (
        <View style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
                <MaterialCommunityIcons
                    name="message-processing-outline"
                    size={s(25)}
                    color={AppColors.primary}
                />
            </View>

            <AppText
                variant="bold"
                style={styles.emptyTitle}
            >
                No issues reported
            </AppText>

            <AppText style={styles.emptyDescription}>
                If something wasn't right with your clean,
                let us know. You can chat with Property Hero
                directly in your ticket.
            </AppText>

            <ReportIssueButton onPress={onReport}/>
        </View>
    );
}

function TicketItem({item, onPress}) {
    const status = String(item.status || 'open').toLowerCase();
    const isClosed = ['resolved', 'closed',].includes(status);

    return (
        <Pressable
            accessibilityRole="button"
            onPress={onPress}
            style={({pressed}) => [
                styles.ticketCard,
                pressed && styles.pressed,
            ]}
        >
            <View style={styles.ticketIcon}>
                <MaterialCommunityIcons
                    name="message-text-outline"
                    size={s(18)}
                    color={AppColors.primary}
                />
            </View>

            <View style={styles.ticketContent}>
                <AppText
                    variant="bold"
                    numberOfLines={2}
                    style={styles.ticketTitle}
                >
                    {item.subject}
                </AppText>

                <AppText style={styles.ticketCategory}>
                    #{item.id} · {formatLabel(item.category)}
                </AppText>

                <View
                    style={[
                        styles.ticketStatusBadge,
                        isClosed && styles.ticketStatusClosed,
                    ]}
                >
                    <AppText
                        style={[
                            styles.ticketStatusText,
                            isClosed && styles.ticketStatusClosedText,
                        ]}
                    >
                        {formatLabel(status)}
                    </AppText>
                </View>
            </View>

            <MaterialCommunityIcons
                name="chevron-right"
                size={s(23)}
                color={AppColors.medGray}
            />
        </Pressable>
    );
}

export default function CustomerJobTickets({route, navigation}) {
    const job =
        route.params?.job ||
        route.params?.jobDetails ||
        {};

    const jobId =
        route.params?.jobId ??
        job?.job_id ??
        job?.id;

    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [refreshKey, setRefreshKey] = useState(0);

    useActiveScreenEffect(
        useCallback(() => {
            let active = true;

            const loadTickets = async () => {
                setLoading(true);
                setError('');

                try {
                    if (!jobId) {
                        throw new Error('Job ID is missing.');
                    }

                    const result =
                        await customerApi.supportTickets({
                            jobId,
                        });

                    if (active) {
                        setItems(
                            Array.isArray(result) ? result : []
                        );
                    }
                } catch (e) {
                    if (active) {
                        setError(
                            e.message ||
                            'Unable to load support tickets.'
                        );
                    }
                } finally {
                    if (active) {
                        setLoading(false);
                    }
                }
            };

            void loadTickets();

            return () => {
                active = false;
            };
        }, [jobId, refreshKey])
    );

    const handleReportIssue = () => {
        navigation.navigate('CustomerCreateJobTicket', {
            jobId,
        });
    };

    const handleOpenTicket = (ticketId) => {
        navigation.navigate('CustomerTicketDetails', {
            ticketId,
        });
    };

    return (
        <View style={styles.container}>
            <JobSummary
                jobId={jobId}
                job={job}
            />

            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator
                        size="large"
                        color={AppColors.primary}
                    />
                </View>
            ) : error ? (
                <View style={styles.errorCard}>
                    <MaterialCommunityIcons
                        name="alert-circle-outline"
                        size={s(30)}
                        color={AppColors.red}
                    />

                    <AppText style={styles.errorText}>
                        {error}
                    </AppText>

                    <Pressable
                        onPress={() =>
                            setRefreshKey(v => v + 1)
                        }
                    >
                        <AppText
                            variant="bold"
                            style={styles.retryText}
                        >
                            Try again
                        </AppText>
                    </Pressable>
                </View>
            ) : items.length === 0 ? (
                <EmptyTickets
                    onReport={handleReportIssue}
                />
            ) : (
                <FlatList
                    data={items}
                    keyExtractor={(item) => String(item.id)}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.listContent}
                    ListHeaderComponent={
                        <View style={styles.listHeader}>
                            <View style={styles.listTitleRow}>
                                <AppText
                                    variant="bold"
                                    style={styles.listTitle}
                                >
                                    Reported issues
                                </AppText>

                                <AppText style={styles.ticketCount}>
                                    {items.length}
                                </AppText>
                            </View>

                            <ReportIssueButton
                                onPress={handleReportIssue}
                            />
                        </View>
                    }
                    renderItem={({item}) => (
                        <TicketItem
                            item={item}
                            onPress={() =>
                                handleOpenTicket(item.id)
                            }
                        />
                    )}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: AppColors.background,
        paddingHorizontal: s(10),
        paddingTop: vs(10),
    },

    pressed: {
        opacity: 0.8,
    },

    // Job Header
    jobHeader: {
        backgroundColor: AppColors.second,
        borderRadius: s(14),
        paddingHorizontal: s(12),
        paddingVertical: vs(11),
        flexDirection: 'row',
        alignItems: 'center',
    },
    jobIcon: {
        width: s(34),
        height: s(34),
        borderRadius: s(11),
        backgroundColor: AppColors.white10,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: s(10),
    },
    jobHeaderContent: {
        flex: 1,
        marginRight: s(8),
    },
    jobTitle: {
        fontSize: s(11),
        color: AppColors.white,
    },
    jobDate: {
        fontSize: s(10),
        color: AppColors.white,
        opacity: 0.7,
        marginTop: vs(3),
    },
    statusBadge: {
        backgroundColor: AppColors.white,
        borderRadius: s(20),
        paddingHorizontal: s(8),
        paddingVertical: vs(5),
    },
    statusText: {
        fontSize: s(8),
        color: AppColors.green,
    },
    statusBadgeNeutral: {
        backgroundColor: AppColors.blueGray,
    },
    statusTextNeutral: {
        color: AppColors.second,
    },

    // Empty State
    emptyCard: {
        backgroundColor: AppColors.white,
        borderRadius: s(18),
        marginTop: vs(12),
        paddingHorizontal: s(18),
        paddingTop: vs(22),
        paddingBottom: vs(16),
        alignItems: 'center',
    },
    emptyIconCircle: {
        width: s(64),
        height: s(64),
        borderRadius: s(32),
        backgroundColor: AppColors.primaryLight,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: vs(16),
    },
    emptyTitle: {
        color: AppColors.second,
        fontSize: s(17),
        textAlign: 'center',
        marginBottom: vs(9),
    },
    emptyDescription: {
        color: AppColors.darkGray,
        fontSize: s(12),
        lineHeight: s(19),
        textAlign: 'center',
        marginBottom: vs(19),
    },

    // Report Button
    reportButton: {
        width: '100%',
        backgroundColor: AppColors.primary,
        borderRadius: s(10),
        minHeight: vs(36),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: s(7),
        paddingVertical: vs(5),
    },
    reportButtonText: {
        color: AppColors.white,
        fontSize: s(13),
    },

    // Loading
    loadingContainer: {
        paddingTop: vs(60),
        alignItems: 'center',
    },

    // Error
    errorCard: {
        backgroundColor: AppColors.white,
        borderRadius: s(16),
        marginTop: vs(12),
        padding: s(24),
        alignItems: 'center',
        gap: vs(12),
    },
    errorText: {
        color: AppColors.red,
        fontSize: s(12),
        textAlign: 'center',
    },
    retryText: {
        color: AppColors.primary,
        fontSize: s(13),
    },

    // Ticket List
    listContent: {
        paddingTop: vs(14),
        paddingBottom: vs(30),
    },
    listHeader: {
        marginBottom: vs(14),
    },
    listTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: vs(13),
        gap: s(8),
    },
    listTitle: {
        fontSize: s(16),
        color: AppColors.second,
    },
    ticketCount: {
        backgroundColor: AppColors.blueGray,
        color: AppColors.second,
        fontSize: s(11),
        overflow: 'hidden',
        paddingHorizontal: s(9),
        paddingVertical: vs(3),
        borderRadius: s(20),
    },

    // Ticket Card
    ticketCard: {
        backgroundColor: AppColors.white,
        borderRadius: s(14),
        padding: s(10),
        marginBottom: vs(10),
        flexDirection: 'row',
        alignItems: 'center',
    },
    ticketIcon: {
        width: s(38),
        height: s(38),
        borderRadius: s(10),
        backgroundColor: AppColors.primaryLight,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: s(12),
    },
    ticketContent: {
        flex: 1,
    },
    ticketTitle: {
        fontSize: s(13),
        color: AppColors.second,
    },
    ticketCategory: {
        fontSize: s(11),
        color: AppColors.darkGray,
        marginTop: vs(5),
    },

    // Ticket Status
    ticketStatusBadge: {
        backgroundColor: AppColors.primaryLight,
        alignSelf: 'flex-start',
        borderRadius: s(20),
        paddingHorizontal: s(9),
        paddingVertical: vs(4),
        marginTop: vs(9),
    },
    ticketStatusText: {
        fontSize: s(10),
        color: AppColors.primary,
    },
    ticketStatusClosed: {
        backgroundColor: `${AppColors.green}1A`,
    },
    ticketStatusClosedText: {
        color: AppColors.green,
    },
});
