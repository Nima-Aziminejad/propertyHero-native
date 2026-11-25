import {useActiveScreenEffect} from '../../../hooks/useActiveScreenEffect';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
    ActivityIndicator,
    FlatList,
    RefreshControl,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';
import {Feather} from '@expo/vector-icons';
import {s, vs} from 'react-native-size-matters';

import {customerApi} from '../../../api';
import AppButton from '../../../components/buttons/AppButton';
import AppTextInput from '../../../components/inputs/AppTextInput';
import AppText from '../../../components/texts/AppText';
import {AppColors} from '../../../styles/colors';
import {
    sharedPaddingBottom,
    sharedPaddingHorizontal,
    sharedPaddingTop,
} from '../../../styles/sharedStyles';

const badgeStyle = (key) => {
    switch (key) {
        case 'accepted':
            return {backgroundColor: `${AppColors.green}1F`, color: AppColors.green};
        case 'rejected':
            return {backgroundColor: `${AppColors.red}1F`, color: AppColors.red};
        case 'waiting_customer':
            return {backgroundColor: `${AppColors.blue}1F`, color: AppColors.blue};
        case 'waiting_admin':
            return {backgroundColor: `${AppColors.yellow}45`, color: AppColors.second};
        default:
            return {backgroundColor: AppColors.lightGray, color: AppColors.darkGray};
    }
};

const formatDate = (value, fallback) => {
    if (fallback) {
        return fallback;
    }

    if (!value) {
        return '';
    }

    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-AU');
};

const CustomerQuoteList = ({navigation}) => {
    const [quotes, setQuotes] = useState([]);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState(null);
    const [pagination, setPagination] = useState(null);
    const requestRef = useRef(null);
    const debounceRef = useRef(null);

    const loadQuotes = useCallback(async ({page = 1, append = false, silent = false} = {}) => {
        requestRef.current?.abort();
        const controller = new AbortController();
        requestRef.current = controller;

        if (!silent) {
            append ? setLoadingMore(true) : setLoading(true);
        }
        setError(null);

        try {
            const result = await customerApi.quotes({
                page,
                perPage: 20,
                search: search.trim(),
                signal: controller.signal,
            });

            setQuotes((current) => append
                ? [...current, ...(result.items || [])]
                : (result.items || [])
            );
            setPagination(result.pagination);
        } catch (requestError) {
            if (requestError?.name === 'AbortError' || requestError?.code === 'REQUEST_ABORTED') {
                return;
            }
            setError(requestError?.message || 'Unable to load your quotes.');
        } finally {
            if (requestRef.current === controller) {
                setLoading(false);
                setLoadingMore(false);
                setRefreshing(false);
            }
        }
    }, [search]);

    useActiveScreenEffect(
        useCallback(() => {
            loadQuotes();
            return () => requestRef.current?.abort();
        }, [loadQuotes])
    );

    useEffect(() => {
        clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => loadQuotes(), 350);
        return () => clearTimeout(debounceRef.current);
    }, [search, loadQuotes]);

    const refresh = useCallback(() => {
        setRefreshing(true);
        loadQuotes({silent: true});
    }, [loadQuotes]);

    const loadMore = useCallback(() => {
        if (
            loadingMore
            || !pagination
            || pagination.current_page >= pagination.last_page
        ) {
            return;
        }

        loadQuotes({
            page: pagination.current_page + 1,
            append: true,
        });
    }, [loadQuotes, loadingMore, pagination]);

    const renderItem = ({item}) => {
        const badge = badgeStyle(item?.last_action?.key);

        return (
            <TouchableOpacity
                style={styles.card}
                activeOpacity={0.75}
                onPress={() => navigation.navigate('CustomerQuoteDetails', {
                    quoteId: item.id,
                })}
            >
                <View style={styles.cardTop}>
                    <View style={styles.cardTitleWrap}>
                        <AppText variant="bold" style={styles.cardTitle}>
                            {item.name || `Quote #${item.id}`}
                        </AppText>
                        <AppText style={styles.serviceText}>
                            {item.service || 'Cleaning Service'}
                        </AppText>
                    </View>
                    <Feather name="chevron-right" size={22} color={AppColors.medGray} />
                </View>

                <AppText style={styles.addressText} numberOfLines={2}>
                    {item.address}{item.postcode ? `, ${item.postcode}` : ''}
                </AppText>

                <View style={styles.cardBottom}>
                    <View style={[styles.badge, {backgroundColor: badge.backgroundColor}]}>
                        <AppText style={[styles.badgeText, {color: badge.color}]}>
                            {item?.last_action?.label || 'In progress'}
                        </AppText>
                    </View>

                    <AppText style={styles.dateText}>
                        {formatDate(item.created_at, item.created_at_display)}
                    </AppText>
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <View style={styles.container}>
            <View style={styles.headerRow}>
                <View style={styles.headingWrap}>
                    <AppText variant="bold" style={styles.heading}>Your Quotes</AppText>
                </View>
            </View>

            <AppTextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search quotes..."
                returnKeyType="search"
            />

            {error ? (
                <View style={styles.messageBox}>
                    <AppText style={styles.errorText}>{error}</AppText>
                    <AppButton title="Try Again" onPress={() => loadQuotes()} style={styles.retryButton} />
                </View>
            ) : loading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={AppColors.primary} />
                </View>
            ) : (
                <FlatList
                    data={quotes}
                    keyExtractor={(item) => String(item.id)}
                    renderItem={renderItem}
                    contentContainerStyle={quotes.length ? styles.list : styles.emptyList}
                    showsVerticalScrollIndicator={false}
                    refreshControl={(
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={refresh}
                            tintColor={AppColors.primary}
                        />
                    )}
                    onEndReached={loadMore}
                    onEndReachedThreshold={0.4}
                    ListFooterComponent={loadingMore ? (
                        <ActivityIndicator color={AppColors.primary} style={styles.footerLoader} />
                    ) : null}
                />
            )}
            <View style={styles.newRequest}>
                <AppButton
                    title="New Request"
                    fullWidth={true}
                    style={styles.newButton}
                    onPress={() => navigation.navigate('CustomerQuoteCreate')}
                />
            </View>
        </View>
    );
};

export default CustomerQuoteList;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: sharedPaddingHorizontal,
        paddingTop: sharedPaddingTop,
        paddingBottom: sharedPaddingBottom,
        backgroundColor: AppColors.white,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(10),
        marginBottom: vs(12),
    },
    headingWrap: {flex: 1},
    heading: {fontSize: s(20), color: AppColors.second},
    subheading: {fontSize: s(12), color: AppColors.medGray, marginTop: vs(3)},
    newRequest:{
        position: 'absolute',
        bottom: sharedPaddingBottom,
        left: s(0),
        right: s(0),
        paddingHorizontal: sharedPaddingHorizontal,
        paddingVertical: s(2)
    },
    newButton: {
        borderRadius:s(5)
    },
    list: {paddingBottom: vs(90)},
    emptyList: {flexGrow: 1},
    card: {
        borderWidth: 1,
        borderColor: AppColors.blueGray,
        borderRadius: s(14),
        padding: s(14),
        marginBottom: vs(10),
        backgroundColor: AppColors.white,
    },
    cardTop: {flexDirection: 'row', alignItems: 'center'},
    cardTitleWrap: {flex: 1},
    cardTitle: {fontSize: s(16), color: AppColors.second},
    serviceText: {fontSize: s(13), color: AppColors.darkGray, marginTop: vs(2)},
    addressText: {fontSize: s(12), color: AppColors.medGray, marginTop: vs(9)},
    cardBottom: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: s(8),
        marginTop: vs(12),
    },
    badge: {borderRadius: s(14), paddingHorizontal: s(10), paddingVertical: vs(5)},
    badgeText: {fontSize: s(11)},
    dateText: {fontSize: s(11), color: AppColors.medGray},
    center: {flex: 1, justifyContent: 'center', alignItems: 'center'},
    messageBox: {paddingVertical: vs(20)},
    errorText: {color: AppColors.red, textAlign: 'center', marginBottom: vs(12)},
    retryButton: {maxWidth: s(180)},
    emptyBox: {flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: s(28)},
    emptyTitle: {fontSize: s(18), color: AppColors.second, marginTop: vs(12)},
    emptyText: {fontSize: s(13), color: AppColors.medGray, textAlign: 'center', marginTop: vs(6)},
    emptyButton: {marginTop: vs(18), maxWidth: s(220)},
    footerLoader: {paddingVertical: vs(12)},
});
