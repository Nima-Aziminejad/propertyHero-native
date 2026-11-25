import {useActiveScreenEffect} from '../../hooks/useActiveScreenEffect';
import React, {useCallback, useMemo, useState,} from 'react';
import {ActivityIndicator, FlatList, Image, RefreshControl, StyleSheet, TouchableOpacity, View,} from 'react-native';
import {Ionicons,} from '@expo/vector-icons';
import {s,} from 'react-native-size-matters';
import AppText from '../../components/texts/AppText';
import {providerApi,} from '../../api';
import {AppColors,} from '../../styles/colors';

const EMPTY_TOTAL_RATE = {
    average: 0,
    total: 0,
    ratings: {
        5: 0,
        4: 0,
        3: 0,
        2: 0,
        1: 0,
    },
};


const ReviewStars = ({rating = 0, size = 17,}) => {
    const normalizedRating =
        Number(rating) || 0;

    return (
        <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map((star) => (
                <Ionicons
                    key={star}
                    name="star"
                    size={s(size)}
                    color={normalizedRating >= star ? AppColors.yellow : AppColors.disabledGray}
                />
            ))}
        </View>
    );
};


const RatingSummary = ({totalRate,}) => {
    const average = Number(totalRate?.average) || 0;
    const total = Number(totalRate?.total) || 0;

    return (
        <View style={styles.summaryCard}>
            <View style={styles.averageSection}>
                <AppText variant="bold" style={styles.averageValue}>
                    {average.toFixed(average % 1 === 0 ? 0 : 1)}
                </AppText>

                <ReviewStars
                    rating={average}
                    size={s(12)}
                />

                <AppText style={styles.reviewCount}>
                    {total}{' '}
                    {total === 1 ? 'review' : 'reviews'}
                </AppText>
            </View>

            <View style={styles.ratingBreakdown}>
                {[5, 4, 3, 2, 1].map(
                    (rating) => {
                        const count = Number(totalRate?.ratings?.[rating]) || 0;
                        const percentage = total > 0 ? count / total : 0;
                        return (
                            <View key={rating} style={styles.ratingRow}>
                                <AppText style={styles.ratingNumber}>
                                    {rating}
                                </AppText>

                                <Ionicons name="star" size={s(13)} color={AppColors.yellow}/>

                                <View style={styles.progressTrack}>
                                    <View style={[styles.progressBar, {width: `${percentage * 100}%`,},]}/>
                                </View>

                                <AppText style={styles.ratingCount}
                                >
                                    {count}
                                </AppText>
                            </View>
                        );
                    }
                )}
            </View>
        </View>
    );
};


const getCustomerName = (customer) => {
    const name = customer?.name ?? '';
    const family = customer?.family ?? '';
    return `${name} ${family}`.trim() || 'Customer';
};


const getInitials = (customer) => {
    const first = customer?.name?.[0] ?? '';
    const last = customer?.family?.[0] ?? '';
    const initials = `${first}${last}`.trim().toUpperCase();
    return initials || 'C';
};


const formatReviewDate = (date) => {
    if (!date) {return '';}
    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) {
        return '';
    }

    return parsedDate.toLocaleDateString(
        'en-AU',
        {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        }
    );
};


const ReviewCard = ({review,}) => {
    const customer = review?.customer;
    const customerName = getCustomerName(customer);
    const initials = getInitials(customer);

    return (
        <View style={styles.reviewCard}>
            <View style={styles.reviewHeader}>
                <View style={styles.customerContainer}>
                    {customer?.photo ? (
                        <Image
                            source={{
                                uri: customer.photo,
                            }}
                            style={styles.avatar}
                        />
                    ) : (
                        <View
                            style={
                                styles.avatarPlaceholder
                            }
                        >
                            <AppText
                                variant="bold"
                                style={
                                    styles.initials
                                }
                            >
                                {initials}
                            </AppText>
                        </View>
                    )}

                    <View style={styles.customerInfo}>
                        <AppText
                            variant="bold"
                            style={styles.customerName}
                            numberOfLines={1}
                        >
                            {customerName}
                        </AppText>

                        <AppText
                            style={styles.reviewDate}
                        >
                            {formatReviewDate(
                                review?.created_at
                            )}
                        </AppText>
                    </View>
                </View>

                <ReviewStars
                    rating={review?.rating}
                    size={15}
                />
            </View>

            {review?.comment ? (
                <AppText style={styles.comment}>
                    {review.comment}
                </AppText>
            ) : null}
        </View>
    );
};


const Review = () => {
    const [
        reviews,
        setReviews,
    ] = useState([]);

    const [
        totalRate,
        setTotalRate,
    ] = useState(
        EMPTY_TOTAL_RATE
    );

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        refreshing,
        setRefreshing,
    ] = useState(false);

    const [
        error,
        setError,
    ] = useState(null);


    const loadReviews =
        useCallback(
            async ({
                       refresh = false,
                       signal = undefined,
                   } = {}) => {
                try {
                    if (refresh) {
                        setRefreshing(true);
                    } else {
                        setLoading(true);
                    }

                    setError(null);

                    const result =
                        await providerApi.reviews({
                            signal,
                        });

                    setReviews(
                        result?.reviews ?? []
                    );

                    setTotalRate(
                        result?.totalRate ??
                        EMPTY_TOTAL_RATE
                    );
                } catch (loadError) {
                    if (
                        loadError?.name ===
                        'AbortError'
                    ) {
                        return;
                    }

                    console.log(
                        'Unable to load reviews:',
                        loadError
                    );

                    setError(
                        loadError?.message ||
                        'Unable to load reviews.'
                    );
                } finally {
                    if (!signal?.aborted) {
                        setLoading(false);
                        setRefreshing(false);
                    }
                }
            },
            []
        );


    useActiveScreenEffect(useCallback(() => {
        const controller =
            new AbortController();

        void loadReviews({
            signal: controller.signal,
        });

        return () => {
            controller.abort();
        };
    }, [loadReviews]));


    const handleRefresh =
        useCallback(() => {
            void loadReviews({
                refresh: true,
            });
        }, [loadReviews]);


    const listHeader =
        useMemo(
            () => (
                <View>
                    <View style={styles.pageHeader}>
                        <AppText
                            variant="bold"
                            style={styles.title}
                        >
                            Reviews
                        </AppText>

                        <AppText
                            style={styles.subtitle}
                        >
                            What customers are saying
                            about your cleaning jobs.
                        </AppText>
                    </View>

                    <RatingSummary
                        totalRate={totalRate}
                    />
                </View>
            ),
            [totalRate]
        );


    if (
        loading &&
        reviews.length === 0
    ) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator
                    size="large"
                    color={AppColors.primary}
                />

                <AppText style={styles.loadingText}>
                    Loading reviews...
                </AppText>
            </View>
        );
    }


    return (
        <View style={styles.container}>
            {error ? (
                <View style={styles.errorBanner}>
                    <AppText
                        style={styles.errorText}
                    >
                        {error}
                    </AppText>

                    <TouchableOpacity
                        onPress={() => {
                            void loadReviews();
                        }}
                    >
                        <AppText
                            variant="bold"
                            style={styles.retryText}
                        >
                            Retry
                        </AppText>
                    </TouchableOpacity>
                </View>
            ) : null}

            <FlatList
                data={reviews}
                keyExtractor={(item) =>
                    String(item.id)
                }
                renderItem={({item}) => (
                    <ReviewCard
                        review={item}
                    />
                )}
                ListHeaderComponent={
                    listHeader
                }
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Ionicons
                            name="star-outline"
                            size={s(45)}
                            color={
                                AppColors.medGray
                            }
                        />

                        <AppText
                            variant="bold"
                            style={styles.emptyTitle}
                        >
                            No reviews yet
                        </AppText>

                        <AppText
                            style={styles.emptyText}
                        >
                            Customer reviews will
                            appear here after they
                            review your completed
                            jobs.
                        </AppText>
                    </View>
                }
                contentContainerStyle={
                    styles.listContent
                }
                showsVerticalScrollIndicator={
                    false
                }
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={handleRefresh}
                        tintColor={
                            AppColors.primary
                        }
                    />
                }
            />
        </View>
    );
};


export default Review;


const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor:
        AppColors.background,
    },

    listContent: {
        paddingHorizontal: s(14),
        paddingTop: s(14),
        paddingBottom: s(30),
    },

    pageHeader: {
        marginBottom: s(14),
    },

    title: {
        fontSize: s(20),
        color: AppColors.second,
    },

    subtitle: {
        marginTop: s(3),
        fontSize: s(13),
        lineHeight: s(19),
        color: AppColors.medGray,
    },

    summaryCard: {
        backgroundColor: AppColors.white,
        borderRadius: s(14),
        padding: s(16),
        marginBottom: s(14),
        flexDirection: 'row',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 1,
        },
        shadowOpacity: 0.06,
        shadowRadius: 4,
        elevation: 2,
    },

    averageSection: {
        width: '32%',
        justifyContent: 'center',
        alignItems: 'center',
        paddingRight: s(8),
    },

    averageValue: {
        fontSize: s(25),
        color: AppColors.second,
        marginBottom: s(5),
    },

    starsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(2),
    },

    reviewCount: {
        marginTop: s(6),
        fontSize: s(12),
        color: AppColors.medGray,
    },

    ratingBreakdown: {
        flex: 1,
        justifyContent: 'center',
        gap: s(5),
    },

    ratingRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },

    ratingNumber: {
        width: s(15),
        fontSize: s(12),
        color: AppColors.darkGray,
    },

    progressTrack: {
        flex: 1,
        height: s(7),
        marginHorizontal: s(7),
        borderRadius: s(10),
        overflow: 'hidden',
        backgroundColor:
        AppColors.blueGray,
    },

    progressBar: {
        height: '100%',
        borderRadius: s(10),
        backgroundColor:
        AppColors.primary,
    },

    ratingCount: {
        width: s(20),
        textAlign: 'right',
        fontSize: s(12),
        color: AppColors.medGray,
    },

    reviewCard: {
        backgroundColor:
        AppColors.white,

        borderRadius: s(14),

        padding: s(14),

        marginBottom: s(12),

        shadowColor: '#000',

        shadowOffset: {
            width: 0,
            height: 1,
        },

        shadowOpacity: 0.05,

        shadowRadius: 4,

        elevation: 2,
    },

    reviewHeader: {
        flexDirection: 'row',
        justifyContent:
            'space-between',
        alignItems: 'flex-start',
        gap: s(8),
    },

    customerContainer: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
    },

    avatar: {
        width: s(42),
        height: s(42),
        borderRadius: s(21),
        backgroundColor:
        AppColors.blueGray,
    },

    avatarPlaceholder: {
        width: s(42),
        height: s(42),
        borderRadius: s(21),

        alignItems: 'center',
        justifyContent: 'center',

        backgroundColor: '#EEF0FF',
    },

    initials: {
        fontSize: s(13),
        color: AppColors.blue,
    },

    customerInfo: {
        flex: 1,
        marginLeft: s(10),
    },

    customerName: {
        fontSize: s(14),
        color: AppColors.second,
    },

    reviewDate: {
        marginTop: s(2),
        fontSize: s(11),
        color: AppColors.medGray,
    },

    comment: {
        marginTop: s(12),
        fontSize: s(13),
        lineHeight: s(19),
        color: AppColors.darkGray,
    },

    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor:
        AppColors.white,
    },

    loadingText: {
        marginTop: s(10),
        fontSize: s(13),
        color: AppColors.medGray,
    },

    errorBanner: {
        marginHorizontal: s(14),
        marginTop: s(12),
        padding: s(12),

        borderRadius: s(10),

        flexDirection: 'row',
        justifyContent:
            'space-between',
        alignItems: 'center',

        backgroundColor: '#FFF1F0',
    },

    errorText: {
        flex: 1,
        marginRight: s(10),
        fontSize: s(12),
        color: AppColors.red,
    },

    retryText: {
        fontSize: s(12),
        color: AppColors.primary,
    },

    emptyContainer: {
        alignItems: 'center',
        paddingHorizontal: s(30),
        paddingVertical: s(50),
    },

    emptyTitle: {
        marginTop: s(12),
        fontSize: s(17),
        color: AppColors.second,
    },

    emptyText: {
        marginTop: s(6),
        fontSize: s(13),
        lineHeight: s(19),
        textAlign: 'center',
        color: AppColors.medGray,
    },
});