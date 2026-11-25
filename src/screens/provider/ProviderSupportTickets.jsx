import {useActiveScreenEffect} from '../../hooks/useActiveScreenEffect';
import React, {useCallback, useRef, useState} from 'react';
import {
    ActivityIndicator,
    FlatList,
    Pressable,
    RefreshControl,
    StyleSheet,
    View,
} from 'react-native';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import {s, vs} from 'react-native-size-matters';

import {providerApi} from '../../api';
import AppText from '../../components/texts/AppText';
import {AppColors} from '../../styles/colors';
import {sharedPaddingBottom} from '../../styles/sharedStyles';

const formatLabel = value =>
    String(value || '')
        .replace(/_/g, ' ')
        .replace(/\b\w/g, character => character.toUpperCase());

const formatDate = value => {
    if (!value) return '';

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';

    return date.toLocaleDateString('en-AU', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
};

function TicketStatus({status}) {
    const key = String(status || 'open').toLowerCase();
    const isResolved = key === 'resolved';
    const isClosed = key === 'closed';

    return (
        <View style={[
            styles.statusBadge,
            isResolved && styles.statusResolved,
            isClosed && styles.statusClosed,
        ]}>
            <AppText
                variant="bold"
                style={[
                    styles.statusText,
                    isResolved && styles.statusResolvedText,
                    isClosed && styles.statusClosedText,
                ]}
                numberOfLines={1}
            >
                {formatLabel(key)}
            </AppText>
        </View>
    );
}

function TicketCard({ticket, onPress}) {
    const lastUpdated = formatDate(ticket.updated_at || ticket.created_at);

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Open support ticket ${ticket.id}: ${ticket.subject || 'Support request'}`}
            onPress={onPress}
            style={({pressed}) => [
                styles.ticketCard,
                pressed && styles.pressed,
            ]}
        >
            <View style={styles.ticketIcon}>
                <MaterialCommunityIcons
                    name="message-text-outline"
                    size={s(20)}
                    color={AppColors.primary}
                />
            </View>

            <View style={styles.ticketContent}>
                <View style={styles.ticketTopRow}>
                    <AppText
                        variant="bold"
                        style={styles.ticketNumber}
                    >
                        Ticket #{ticket.id}
                    </AppText>
                    <TicketStatus status={ticket.status}/>
                </View>

                <AppText
                    variant="bold"
                    style={styles.ticketTitle}
                    numberOfLines={2}
                >
                    {ticket.subject || 'Support request'}
                </AppText>

                <AppText style={styles.ticketMeta} numberOfLines={2}>
                    Job #{ticket.service_job_id}
                    {ticket.category ? `  ·  ${formatLabel(ticket.category)}` : ''}
                </AppText>

                {!!lastUpdated && (
                    <View style={styles.updatedRow}>
                        <MaterialCommunityIcons
                            name="clock-outline"
                            size={s(13)}
                            color={AppColors.medGray}
                        />
                        <AppText style={styles.updatedText}>
                            Updated {lastUpdated}
                        </AppText>
                    </View>
                )}
            </View>

            <MaterialCommunityIcons
                name="chevron-right"
                size={s(23)}
                color={AppColors.medGray}
            />
        </Pressable>
    );
}

function EmptyTickets() {
    return (
        <View style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
                <MaterialCommunityIcons
                    name="message-processing-outline"
                    size={s(28)}
                    color={AppColors.primary}
                />
            </View>

            <AppText variant="bold" style={styles.emptyTitle}>
                No support requests yet
            </AppText>
            <AppText style={styles.emptyDescription}>
                When Property Hero invites you to help with a job-related
                support request, it will appear here.
            </AppText>

            <View style={styles.emptyNotice}>
                <MaterialCommunityIcons
                    name="shield-check-outline"
                    size={s(18)}
                    color={AppColors.second}
                />
                <AppText style={styles.emptyNoticeText}>
                    Only Property Hero administrators can share a ticket
                    with you.
                </AppText>
            </View>
        </View>
    );
}

export default function ProviderSupportTickets({navigation}) {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState('');
    const requestIdRef = useRef(0);

    const fetchTickets = useCallback(async ({refresh = false, signal} = {}) => {
        const requestId = ++requestIdRef.current;

        if (refresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }
        setError('');

        try {
            const result = await providerApi.supportTickets({signal});

            if (requestId !== requestIdRef.current) return;

            // Support both a direct list and a paginated {data: []} response.
            const tickets = Array.isArray(result)
                ? result
                : Array.isArray(result?.data)
                    ? result.data
                    : [];

            setItems(tickets);
        } catch (requestError) {
            if (requestId !== requestIdRef.current ||
                requestError?.name === 'AbortError' ||
                requestError?.code === 'REQUEST_ABORTED') {
                return;
            }

            setError(requestError?.message || 'Unable to load support requests.');
        } finally {
            if (requestId === requestIdRef.current) {
                setLoading(false);
                setRefreshing(false);
            }
        }
    }, []);

    useActiveScreenEffect(
        useCallback(() => {
            const controller = new AbortController();
            void fetchTickets({signal: controller.signal});

            return () => {
                requestIdRef.current += 1;
                controller.abort();
            };
        }, [fetchTickets])
    );

    const handleRefresh = useCallback(() => {
        if (!refreshing) {
            void fetchTickets({refresh: true});
        }
    }, [fetchTickets, refreshing]);

    const handleOpenTicket = useCallback(ticket => {
        navigation.navigate('ProviderTicketDetails', {
            ticketId: ticket.id,
        });
    }, [navigation]);

    return (
        <View style={styles.container}>
            <View style={styles.hero}>
                <View style={styles.heroIcon}>
                    <MaterialCommunityIcons
                        name="shield-account-outline"
                        size={s(24)}
                        color={AppColors.white}
                    />
                </View>
                <View style={styles.heroContent}>
                    <AppText variant="bold" style={styles.heroTitle}>
                        Property Hero Support
                    </AppText>
                    <AppText style={styles.heroSubtitle}>
                        Private conversations with our admin team
                    </AppText>
                </View>
            </View>

            <View style={styles.privacyBanner}>
                <MaterialCommunityIcons
                    name="lock-outline"
                    size={s(18)}
                    color={AppColors.second}
                />
                <AppText style={styles.privacyText}>
                    You only see requests an administrator has shared with you.
                    Your replies go to Property Hero, not the customer.
                </AppText>
            </View>

            {loading && items.length === 0 ? (
                <View style={styles.centerContent}>
                    <ActivityIndicator size="large" color={AppColors.primary}/>
                </View>
            ) : error && items.length === 0 ? (
                <View style={styles.errorCard}>
                    <MaterialCommunityIcons
                        name="alert-circle-outline"
                        size={s(28)}
                        color={AppColors.red}
                    />
                    <AppText style={styles.errorText}>{error}</AppText>
                    <Pressable
                        accessibilityRole="button"
                        onPress={() => void fetchTickets()}
                        style={({pressed}) => [
                            styles.retryButton,
                            pressed && styles.pressed,
                        ]}
                    >
                        <MaterialCommunityIcons
                            name="refresh"
                            size={s(18)}
                            color={AppColors.white}
                        />
                        <AppText variant="bold" style={styles.retryText}>
                            Try again
                        </AppText>
                    </Pressable>
                </View>
            ) : (
                <FlatList
                    data={items}
                    keyExtractor={item => String(item.id)}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.listContent}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={handleRefresh}
                            colors={[AppColors.primary]}
                            tintColor={AppColors.primary}
                        />
                    }
                    ListHeaderComponent={
                        <View style={styles.listHeader}>
                            <View style={styles.listTitleRow}>
                                <AppText variant="bold" style={styles.listTitle}>
                                    Support requests
                                </AppText>
                                <View style={styles.countBadge}>
                                    <AppText variant="bold" style={styles.countText}>
                                        {items.length}
                                    </AppText>
                                </View>
                            </View>
                            {!!error && (
                                <AppText style={styles.inlineError}>{error}</AppText>
                            )}
                        </View>
                    }
                    ListEmptyComponent={<EmptyTickets/>}
                    renderItem={({item}) => (
                        <TicketCard
                            ticket={item}
                            onPress={() => handleOpenTicket(item)}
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
    pressed: {opacity: 0.75},
    hero: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: AppColors.second,
        borderRadius: s(14),
        paddingHorizontal: s(14),
        paddingVertical: vs(17),
    },
    heroIcon: {
        width: s(43),
        height: s(43),
        borderRadius: s(12),
        backgroundColor: AppColors.white10,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: s(12),
    },
    heroContent: {flex: 1},
    heroTitle: {
        color: AppColors.white,
        fontSize: s(15),
    },
    heroSubtitle: {
        color: AppColors.white,
        opacity: 0.75,
        marginTop: vs(4),
        fontSize: s(11),
        lineHeight: s(17),
    },
    privacyBanner: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        backgroundColor: AppColors.blueGray,
        borderRadius: s(12),
        padding: s(12),
        gap: s(9),
        marginTop: vs(12),
    },
    privacyText: {
        flex: 1,
        color: AppColors.second,
        fontSize: s(11),
        lineHeight: s(18),
    },
    centerContent: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    listContent: {
        paddingTop: vs(15),
        paddingBottom: sharedPaddingBottom + vs(15),
        flexGrow: 1,
    },
    listHeader: {marginBottom: vs(12)},
    listTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(8),
    },
    listTitle: {
        color: AppColors.second,
        fontSize: s(16),
    },
    countBadge: {
        backgroundColor: AppColors.blueGray,
        borderRadius: s(15),
        paddingHorizontal: s(9),
        paddingVertical: vs(3),
        alignItems: 'center',
    },
    countText: {
        color: AppColors.second,
        fontSize: s(10),
    },
    ticketCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: AppColors.white,
        borderRadius: s(14),
        padding: s(13),
        marginBottom: vs(10),
        gap: s(10),
        borderWidth: 1,
        borderColor: AppColors.blueGray,
    },
    ticketIcon: {
        width: s(42),
        height: s(42),
        borderRadius: s(12),
        backgroundColor: AppColors.primaryLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    ticketContent: {flex: 1, minWidth: 0},
    ticketTopRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: s(6),
    },
    ticketNumber: {
        color: AppColors.darkGray,
        fontSize: s(10),
        flexShrink: 1,
    },
    ticketTitle: {
        color: AppColors.second,
        fontSize: s(13),
        marginTop: vs(5),
    },
    ticketMeta: {
        color: AppColors.darkGray,
        fontSize: s(11),
        marginTop: vs(5),
    },
    updatedRow: {
        flexDirection: 'row',
        gap: s(5),
        alignItems: 'center',
        marginTop: vs(7),
    },
    updatedText: {
        color: AppColors.medGray,
        fontSize: s(10),
    },
    statusBadge: {
        maxWidth: '72%',
        backgroundColor: AppColors.primaryLight,
        borderRadius: s(20),
        paddingHorizontal: s(8),
        paddingVertical: vs(4),
    },
    statusText: {
        fontSize: s(9),
        color: AppColors.primary,
    },
    statusResolved: {backgroundColor: `${AppColors.green}1A`},
    statusResolvedText: {color: AppColors.green},
    statusClosed: {backgroundColor: AppColors.lightGray},
    statusClosedText: {color: AppColors.darkGray},
    emptyCard: {
        backgroundColor: AppColors.white,
        borderRadius: s(18),
        paddingHorizontal: s(18),
        paddingTop: vs(24),
        paddingBottom: vs(18),
        alignItems: 'center',
    },
    emptyIconCircle: {
        width: s(68),
        height: s(68),
        borderRadius: s(34),
        backgroundColor: AppColors.primaryLight,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: vs(14),
    },
    emptyTitle: {
        color: AppColors.second,
        fontSize: s(16),
        textAlign: 'center',
    },
    emptyDescription: {
        color: AppColors.darkGray,
        fontSize: s(12),
        lineHeight: s(20),
        textAlign: 'center',
        marginTop: vs(10),
        marginBottom: vs(18),
    },
    emptyNotice: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: s(9),
        backgroundColor: AppColors.blueGray,
        borderRadius: s(11),
        padding: s(12),
    },
    emptyNoticeText: {
        flex: 1,
        color: AppColors.second,
        fontSize: s(11),
        lineHeight: s(18),
    },
    errorCard: {
        backgroundColor: AppColors.white,
        marginTop: vs(12),
        borderRadius: s(16),
        padding: s(20),
        alignItems: 'center',
        gap: vs(12),
    },
    errorText: {
        color: AppColors.red,
        fontSize: s(12),
        textAlign: 'center',
    },
    inlineError: {
        color: AppColors.red,
        fontSize: s(11),
        marginTop: vs(5),
    },
    retryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(7),
        paddingVertical: vs(10),
        paddingHorizontal: s(15),
        backgroundColor: AppColors.primary,
        borderRadius: s(10),
    },
    retryText: {color: AppColors.white, fontSize: s(12)},
});