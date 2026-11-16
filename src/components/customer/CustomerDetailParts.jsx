import React from 'react';
import {
    Text,
    StyleSheet,
    View,
    FlatList
} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {s} from 'react-native-size-matters';

import AppText from '../texts/AppText';
import {AppColors} from '../../styles/colors';
import {sharedPaddingHorizontal} from "../../styles/sharedStyles";

export const SectionCard = ({title, children, backgroundColor = AppColors.white}) => {
    return (
        <View style={[styles.sectionCard, { backgroundColor }]} >
            <AppText variant="bold" style={styles.sectionTitle}>
                {title}
            </AppText>

            <View style={styles.sectionBody}>
                {children}
            </View>
        </View>
    );
};

export const DetailRow = ({label, value}) => {
    if (value === null || value === undefined || value === '') {
        return null;
    }

    return (
        <View style={styles.row}>
            <AppText variant="medium" style={styles.label}>
                {label}
            </AppText>

            <AppText variant="medium" style={styles.value}>
                {String(value)}
            </AppText>
        </View>
    );
};
export const ReviewCard = ({ rating, comment, backgroundColor = AppColors.lightGray }) => {
    const value = Math.round(Number(rating) || 0);

    return (
        <View style={[styles.reviewCard, { backgroundColor }]}>
            <View style={styles.reviewHeader}>
                <AppText variant="bold" style={styles.reviewTitle}>
                    Your review
                </AppText>

                {value > 0 ? (
                    <View
                        style={styles.stars}
                        accessible
                        accessibilityLabel={`${value} out of 5 stars`}
                    >
                        {[1, 2, 3, 4, 5].map((i) => (
                            <Ionicons
                                key={i}
                                name={i <= value ? 'star' : 'star-outline'}
                                size={s(15)}
                                color={i <= value ? AppColors.yellow : AppColors.medGray}
                            />
                        ))}
                    </View>
                ) : (
                    <AppText variant="medium" style={styles.reviewMeta}>Submitted</AppText>
                )}
            </View>

            {comment ? (
                <AppText variant="medium" style={styles.reviewComment}>
                    “{comment}”
                </AppText>
            ) : null}
        </View>
    );
};

export const StatusBadge = ({label, status}) => {
    const normalized = String(status || '').toLowerCase();

    const badgeStyle = normalized === 'completed'
        ? styles.completedBadge
        : normalized === 'cancel' || normalized === 'cancelled'
            ? styles.cancelledBadge
            : normalized === 'pending' || normalized === 'interruption'
                ? styles.pendingBadge
                : styles.upcomingBadge;

    return (
        <View style={[styles.badge, badgeStyle]}>
            <AppText variant="bold" style={styles.badgeText}>
                {label || status || 'Scheduled'}
            </AppText>
        </View>
    );
};

export const ProviderCard = ({provider}) => {
    if (!provider) {
        return (
            <View style={styles.providerEmpty}>
                <View style={styles.providerTextWrap}>
                    <AppText variant="bold" style={styles.providerName}>
                        Awaiting assignment
                    </AppText>

                    <AppText variant="medium" style={styles.providerMeta}>
                        Property Hero is currently assigning a cleaner to this booking.
                    </AppText>
                </View>
            </View>
        );
    }

    const isTeam = String(provider?.type || '').toLowerCase().includes('team');

    return (
        <View style={styles.providerRow}>

            <View style={styles.providerTextWrap}>
                <AppText variant="bold" style={styles.providerName}>
                    {provider?.name || 'Provider'} ({isTeam ? 'Team' : 'Individual'})
                </AppText>
                {isTeam && (
                    <View style={styles.memberList}>
                        {(provider.members ?? []).map((item) => (
                            <View key={item.id} style={styles.memberRow}>
                                <AppText variant="medium" style={styles.memberBullet}>
                                    •
                                </AppText>

                                <AppText variant="medium" style={styles.memberName}>
                                    {item.name}
                                </AppText>
                            </View>
                        ))}
                    </View>
                )}

            </View>
        </View>
    );
};

export const ParameterRows = ({parameters}) => {
    if (!parameters || typeof parameters !== 'object') {
        return null;
    }

    return Object.entries(parameters).map(([label, value]) => (
        <DetailRow
            key={label}
            label={label}
            value={value}
        />
    ));
};
export const ExtraRows = ({parameters}) => {
    if (!Array.isArray(parameters) || parameters.length === 0) {
        return null;
    }

    return parameters.map((item) => (
        <DetailRow
            key={item.id}
            label={item.name}
            value={item.number}
        />
    ));
};
const styles = StyleSheet.create({
    sectionCard: {
        borderRadius: s(10),
        paddingVertical: s(7),
        paddingHorizontal: s(10),
        marginBottom: s(5)
    },
    sectionTitle: {
        fontSize: s(15),
        color: AppColors.second,
        paddingHorizontal: s(1),
    },
    sectionBody: {
        paddingHorizontal: s(1),
        paddingVertical: s(6),
        flexDirection: 'column',
        gap: s(4)
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        gap: s(12),
    },
    label: {
        flex: 0.42,
        fontSize: s(13),
        color: AppColors.medGray,
    },
    value: {
        flex: 0.58,
        fontSize: s(13),
        textAlign: 'right',
        color: AppColors.black,
    },
    badge: {
        alignSelf: 'flex-start',
        borderRadius: s(4),
        paddingHorizontal: s(6),
        paddingVertical: s(4),
    },
    badgeText: {
        fontSize: s(10),
        color: AppColors.white,
    },
    completedBadge: {
        backgroundColor: '#3C9D5B',
    },
    cancelledBadge: {
        backgroundColor: AppColors.red,
    },
    pendingBadge: {
        backgroundColor: '#777777',
    },
    upcomingBadge: {
        backgroundColor: AppColors.blue,
    },
    providerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(1),
        paddingVertical: s(1),
    },
    providerEmpty: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: s(1),
    },
    avatar: {
        width: s(50),
        height: s(50),
        borderRadius: s(25),
        backgroundColor: AppColors.lightGray,
    },
    avatarFallback: {
        width: s(50),
        height: s(50),
        borderRadius: s(25),
        backgroundColor: AppColors.blueGray,
        alignItems: 'center',
        justifyContent: 'center',
    },
    providerTextWrap: {
        flex: 1,
    },
    providerName: {
        fontSize: s(12),
        color: AppColors.black,
    },
    providerMeta: {
        fontSize: s(12),
        color: AppColors.medGray,
        lineHeight: s(17),
    },
    memberList: {
        marginTop: s(4),
        gap: s(2),
        marginLeft: s(4)
    },

    memberRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(5),
    },

    memberBullet: {
        fontSize: s(12),
        color: AppColors.medGray,
    },

    memberName: {
        fontSize: s(12),
        color: AppColors.medGray,
    },
    reviewCard: {
        borderRadius: s(10),
        paddingVertical: s(10),
        paddingHorizontal: s(12),
        gap: s(6),
    },
    reviewHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    reviewTitle: {
        fontSize: s(13),
        color: AppColors.darkGray,
    },
    stars: {
        flexDirection: 'row',
        gap: s(2),
    },
    reviewMeta: {
        fontSize: s(12),
        color: AppColors.medGray,
    },
    reviewComment: {
        fontSize: s(13),
        lineHeight: s(19),
        color: AppColors.black,
    },
});
