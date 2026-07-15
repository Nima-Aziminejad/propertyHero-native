import React, {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';

import {
    View,
    StyleSheet,
    Pressable,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
    AppState,
} from 'react-native';

import {
    useFocusEffect,
    useNavigation,
} from '@react-navigation/native';

import {
    Ionicons,
    MaterialIcons,
    AntDesign,
    EvilIcons,
} from '@expo/vector-icons';

import {s} from 'react-native-size-matters';

import AgendaListCalender
    from '../../components/calender/AgendaListCalender';

import {
    sharedPaddingHorizontal,
    sharedPaddingBottom,
    sharedPaddingTop,
} from '../../styles/sharedStyles';

import {AppColors} from '../../styles/colors';
import AppText from '../../components/texts/AppText';
import AppButton from '../../components/buttons/AppButton';
import {api} from '../../api/client';
import {formatPrettyDate} from '../../utils/dateUtils';

const REFRESH_INTERVAL = 21600000;

const pad = (number) => (
    Number(number) < 10
        ? `0${Number(number)}`
        : `${Number(number)}`
);

const ymKey = (year, month) => (
    `${Number(year)}-${pad(month)}`
);

const getTodayYMD = () => {
    const date = new Date();

    return [
        date.getFullYear(),
        pad(date.getMonth() + 1),
        pad(date.getDate()),
    ].join('-');
};

const getCurrentYM = () => {
    const date = new Date();

    return ymKey(
        date.getFullYear(),
        date.getMonth() + 1
    );
};

const normalizeDate = (input) => {
    if (!input) {
        return null;
    }

    const rawValue = String(input).trim();
    const directParts = rawValue.slice(0, 10).split('-');

    if (directParts.length === 3) {
        const year = Number(directParts[0]);
        const month = Number(directParts[1]);
        const day = Number(directParts[2]);

        if (
            Number.isInteger(year) &&
            Number.isInteger(month) &&
            Number.isInteger(day) &&
            month >= 1 &&
            month <= 12 &&
            day >= 1 &&
            day <= 31
        ) {
            return [
                year,
                pad(month),
                pad(day),
            ].join('-');
        }
    }

    const parsedDate = new Date(input);

    if (Number.isNaN(parsedDate.getTime())) {
        return null;
    }

    return [
        parsedDate.getFullYear(),
        pad(parsedDate.getMonth() + 1),
        pad(parsedDate.getDate()),
    ].join('-');
};

const initialYM = getCurrentYM();

const ItemCard = React.memo(function ItemCard({
                                                  item,
                                                  onViewDetail,
                                              }) {
    return (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <AppText
                    variant="bold"
                    style={styles.customerText}
                >
                    {item.customer || '(No customer)'}
                </AppText>

                <AppText
                    variant="medium"
                    style={styles.jobIdText}
                >
                    Job Id: {item.jobId || item.id}
                </AppText>
            </View>

            <View style={styles.cardBody}>
                <View style={styles.cardBodyItem}>
                    <View style={styles.cardBodyRow}>
                        <Ionicons
                            name="calendar-outline"
                            size={20}
                            color="black"
                        />

                        <AppText
                            variant="medium"
                            style={styles.metaText}
                        >
                            {formatPrettyDate(item.date)}
                        </AppText>
                    </View>

                    <View style={styles.cardBodyRow}>
                        <MaterialIcons
                            name="access-time"
                            size={18}
                            color="black"
                        />

                        <AppText
                            variant="medium"
                            style={styles.metaText}
                        >
                            {item.time || 'Not specified'}
                        </AppText>
                    </View>
                </View>

                <View style={styles.cardBodyItem}>
                    <View style={styles.cardBodyRow}>
                        <AntDesign
                            name="info-circle"
                            size={20}
                            color="black"
                        />

                        <AppText
                            variant="medium"
                            style={styles.metaText}
                        >
                            {item.type || 'Not specified'}
                        </AppText>
                    </View>
                </View>

                <View style={styles.cardBodyItem}>
                    <View style={styles.cardBodyRow}>
                        <EvilIcons
                            name="location"
                            size={20}
                            color="black"
                        />

                        <AppText
                            variant="medium"
                            style={styles.metaText}
                        >
                            {item.address || 'Address not available'}
                        </AppText>
                    </View>
                </View>
            </View>

            <View style={styles.footer}>
                <TouchableOpacity
                    onPress={() => onViewDetail(item)}
                    style={styles.detailButton}
                    activeOpacity={0.8}
                >
                    <AppText
                        variant="bold"
                        style={styles.detailButtonText}
                    >
                        View Detail
                    </AppText>
                </TouchableOpacity>
            </View>
        </View>
    );
});

const EmptyCard = React.memo(function EmptyCard() {
    return (
        <View style={styles.emptyCard}>
            <AppText style={styles.emptyText}>
                You have no booking for today
            </AppText>
        </View>
    );
});

const DashboardScreen = () => {
    const navigation = useNavigation();

    const [monthCache, setMonthCache] = useState({});
    const [activeYM, setActiveYM] = useState(initialYM);
    const [loadingMonths, setLoadingMonths] = useState({});
    const [error, setError] = useState(null);
    const [activeMode, setActiveMode] = useState('calendar');

    const monthCacheRef = useRef({});
    const activeYMRef = useRef(initialYM);
    const activeModeRef = useRef('calendar');

    const pendingMonthsRef = useRef(new Set());
    const abortControllersRef = useRef(new Map());
    const requestVersionsRef = useRef(new Map());

    const isScreenFocusedRef = useRef(false);
    const appStateRef = useRef(AppState.currentState);

    const saveMonthJobs = useCallback((key, jobs) => {
        setMonthCache((currentCache) => {
            const nextCache = {
                ...currentCache,
                [key]: Array.isArray(jobs)
                    ? jobs
                    : [],
            };

            monthCacheRef.current = nextCache;

            return nextCache;
        });
    }, []);

    const setMonthLoading = useCallback((key, isLoading) => {
        setLoadingMonths((current) => {
            if (isLoading) {
                return {
                    ...current,
                    [key]: true,
                };
            }

            const next = {...current};
            delete next[key];

            return next;
        });
    }, []);

    const loadMonth = useCallback(async ({
                                             year,
                                             month,
                                             forceRefresh = false,
                                             activateMonth = true,
                                         }) => {
        const numericYear = Number(year);
        const numericMonth = Number(month);

        if (
            !Number.isInteger(numericYear) ||
            !Number.isInteger(numericMonth) ||
            numericMonth < 1 ||
            numericMonth > 12
        ) {
            return;
        }

        const key = ymKey(
            numericYear,
            numericMonth
        );

        if (activateMonth) {
            activeYMRef.current = key;
            setActiveYM(key);
        }

        setError(null);

        const isCached =
            Object.prototype.hasOwnProperty.call(
                monthCacheRef.current,
                key
            );

        if (isCached && !forceRefresh) {
            return;
        }

        if (pendingMonthsRef.current.has(key)) {
            return;
        }

        const requestVersion =
            (requestVersionsRef.current.get(key) || 0) + 1;

        requestVersionsRef.current.set(
            key,
            requestVersion
        );

        const controller = new AbortController();

        pendingMonthsRef.current.add(key);
        abortControllersRef.current.set(key, controller);
        setMonthLoading(key, true);

        try {
            const result = await api.providerJobs({
                year: numericYear,
                month: numericMonth,
                signal: controller.signal,
            });

            const latestVersion =
                requestVersionsRef.current.get(key);

            if (latestVersion !== requestVersion) {
                return;
            }

            saveMonthJobs(
                key,
                Array.isArray(result?.jobs)
                    ? result.jobs
                    : []
            );
        } catch (requestError) {
            if (
                requestError?.code === 'REQUEST_ABORTED' ||
                requestError?.name === 'AbortError' ||
                requestError?.name === 'CanceledError'
            ) {
                return;
            }

            /*
             * An empty month is valid.
             * Some APIs return 404 or 204 when there are no jobs.
             */
            if (
                requestError?.status === 404 ||
                requestError?.status === 204
            ) {
                saveMonthJobs(key, []);
                setError(null);
                return;
            }

            console.error(
                'Failed to fetch provider jobs:',
                requestError?.data ||
                requestError?.message ||
                requestError
            );

            if (requestError?.status === 401) {
                setError(
                    'Your session has expired. Please log in again.'
                );

                return;
            }

            if (requestError?.status === 403) {
                setError(
                    'You do not have permission to view provider jobs.'
                );

                return;
            }

            setError(
                requestError?.message ||
                'Unable to load bookings. Check your connection and try again.'
            );
        } finally {
            const storedController =
                abortControllersRef.current.get(key);

            if (storedController === controller) {
                pendingMonthsRef.current.delete(key);
                abortControllersRef.current.delete(key);
                setMonthLoading(key, false);
            }
        }
    }, [
        saveMonthJobs,
        setMonthLoading,
    ]);

    const handleNeedMonth = useCallback((
        year,
        month,
        forceRefresh = false
    ) => {
        return loadMonth({
            year,
            month,
            forceRefresh,
            activateMonth: true,
        });
    }, [loadMonth]);

    const refreshVisibleData = useCallback(() => {
        if (activeModeRef.current === 'list') {
            const today = new Date();

            return loadMonth({
                year: today.getFullYear(),
                month: today.getMonth() + 1,
                forceRefresh: true,
                activateMonth: false,
            });
        }

        const [year, month] =
            activeYMRef.current
                .split('-')
                .map(Number);

        return loadMonth({
            year,
            month,
            forceRefresh: true,
            activateMonth: false,
        });
    }, [loadMonth]);

    const resetToCurrentMonth = useCallback(() => {
        const today = new Date();

        const currentYear = today.getFullYear();
        const currentMonth = today.getMonth() + 1;
        const currentMonthKey = ymKey(
            currentYear,
            currentMonth
        );
        activeModeRef.current = 'calendar';
        setActiveMode('calendar');

        activeYMRef.current = currentMonthKey;
        setActiveYM(currentMonthKey);

        setError(null);

        return loadMonth({
            year: currentYear,
            month: currentMonth,
            forceRefresh: true,
            activateMonth: false,
        });
    }, [loadMonth]);

    useFocusEffect(
        useCallback(() => {
            isScreenFocusedRef.current = true;

            resetToCurrentMonth();

            return () => {
                isScreenFocusedRef.current = false;

                for (
                    const controller
                    of abortControllersRef.current.values()
                    ) {
                    controller.abort();
                }

                abortControllersRef.current.clear();
                pendingMonthsRef.current.clear();
                setLoadingMonths({});
            };
        }, [resetToCurrentMonth])
    );
    useEffect(() => {
        const subscription = AppState.addEventListener(
            'change',
            (nextAppState) => {
                const previousState =
                    appStateRef.current;

                const wasInactive =
                    previousState === 'background' ||
                    previousState === 'inactive';

                const isNowActive =
                    nextAppState === 'active';

                appStateRef.current = nextAppState;

                if (
                    wasInactive &&
                    isNowActive &&
                    isScreenFocusedRef.current
                ) {
                    refreshVisibleData();
                }
            }
        );

        return () => {
            subscription.remove();
        };
    }, [refreshVisibleData]);

    useEffect(() => {
        const intervalId = setInterval(() => {
            if (!isScreenFocusedRef.current) {
                return;
            }

            refreshVisibleData();
        }, REFRESH_INTERVAL);

        return () => {
            clearInterval(intervalId);
        };
    }, [refreshVisibleData]);

    const changeMode = useCallback((mode) => {
        activeModeRef.current = mode;
        setActiveMode(mode);
        setError(null);

        if (mode === 'list') {
            /*
             * List mode always loads today's month,
             * without changing the selected calendar month.
             */
            const today = new Date();

            loadMonth({
                year: today.getFullYear(),
                month: today.getMonth() + 1,
                forceRefresh: true,
                activateMonth: false,
            });

            return;
        }

        /*
         * Return to the month that was previously visible
         * in calendar mode.
         */
        const [year, month] =
            activeYMRef.current
                .split('-')
                .map(Number);

        loadMonth({
            year,
            month,
            forceRefresh: true,
            activateMonth: false,
        });
    }, [loadMonth]);

    const calendarJobs = useMemo(() => {
        return monthCache[activeYM] ?? [];
    }, [
        monthCache,
        activeYM,
    ]);

    const currentYM = getCurrentYM();

    const currentMonthJobs = useMemo(() => {
        return monthCache[currentYM] ?? [];
    }, [
        monthCache,
        currentYM,
    ]);

    const todayBookings = useMemo(() => {
        const today = getTodayYMD();

        return currentMonthJobs.filter((job) => (
            normalizeDate(job?.date) === today
        ));
    }, [currentMonthJobs]);

    const calendarLoading = Boolean(
        loadingMonths[activeYM]
    );

    const listLoading = Boolean(
        loadingMonths[currentYM]
    );

    const handleViewDetail = useCallback((item) => {
        const jobId = item?.jobId || item?.id;

        if (!jobId) {
            return;
        }

        navigation.navigate('BookingDetails', {
            jobId,
        });
    }, [navigation]);

    const handleRetry = useCallback(() => {
        setError(null);
        refreshVisibleData();
    }, [refreshVisibleData]);

    const renderListItem = useCallback(({item}) => {
        return (
            <ItemCard
                item={item}
                onViewDetail={handleViewDetail}
            />
        );
    }, [handleViewDetail]);

    const keyExtractor = useCallback((item, index) => {
        return String(
            item?.jobId ||
            item?.id ||
            `job-${index}`
        );
    }, []);

    return (
        <View style={styles.container}>
            <View style={styles.content}>
                {error ? (
                    <View style={styles.errorBox}>
                        <AppText style={styles.errorText}>
                            {error}
                        </AppText>

                        <AppButton
                            style={styles.retryButton}
                            onPress={handleRetry}
                            title="Try Again"
                        />
                    </View>
                ) : null}

                {activeMode === 'calendar' ? (
                    <>
                        <View style={styles.box}>
                            <View style={styles.circle}>
                                <View style={styles.blueCircle} />

                                <AppText variant="medium">
                                    Upcoming
                                </AppText>
                            </View>

                            <View style={styles.circle}>
                                <View style={styles.yellowCircle} />

                                <AppText variant="medium">
                                    Completed
                                </AppText>
                            </View>
                            <View style={styles.circle}>
                                <View style={styles.redCircle} />

                                <AppText variant="medium">
                                    Incomplete
                                </AppText>
                            </View>
                        </View>

                        <AgendaListCalender
                            jobs={calendarJobs}
                            activeYM={activeYM}
                            edgePadding={
                                sharedPaddingHorizontal
                            }
                            loading={calendarLoading}
                            onNeedMonth={handleNeedMonth}
                        />
                    </>
                ) : (
                    <View style={styles.listContainer}>
                        <View style={styles.listTitleRow}>
                            <View style={styles.todayStyle}>
                                <AppText
                                    variant="bold"
                                    style={styles.listTitle}
                                >
                                    Today’s bookings
                                </AppText>

                                <AppText
                                    variant="medium"
                                    style={styles.listDate}
                                >
                                    {formatPrettyDate(
                                        getTodayYMD()
                                    )}
                                </AppText>
                            </View>

                            {listLoading ? (
                                <ActivityIndicator
                                    size="small"
                                    color={AppColors.primary}
                                />
                            ) : null}
                        </View>

                        <FlatList
                            data={todayBookings}
                            renderItem={renderListItem}
                            keyExtractor={keyExtractor}

                            initialNumToRender={5}
                            maxToRenderPerBatch={5}
                            updateCellsBatchingPeriod={100}
                            windowSize={5}
                            removeClippedSubviews={true}

                            ListEmptyComponent={
                                listLoading
                                    ? null
                                    : <EmptyCard />
                            }
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={styles.listContent}
                        />
                    </View>
                )}
            </View>

            <View style={styles.containerTwo}>
                <Pressable
                    onPress={() => changeMode('calendar')}
                    style={({pressed}) => [
                        styles.button,
                        activeMode === 'calendar' &&
                        styles.activeButton,
                        pressed && styles.pressed,
                    ]}
                >
                    <Ionicons
                        name="calendar-outline"
                        size={s(24)}
                        color={
                            activeMode === 'calendar'
                                ? '#ffffff'
                                : '#102A43'
                        }
                    />
                </Pressable>

                <Pressable
                    onPress={() => changeMode('list')}
                    style={({pressed}) => [
                        styles.button,
                        activeMode === 'list' &&
                        styles.activeButton,
                        pressed && styles.pressed,
                    ]}
                >
                    <Ionicons
                        name="list-outline"
                        size={s(26)}
                        color={
                            activeMode === 'list'
                                ? '#ffffff'
                                : '#102A43'
                        }
                    />
                </Pressable>
            </View>
        </View>
    );
};

export default DashboardScreen;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: sharedPaddingHorizontal,
        paddingTop: sharedPaddingTop,
        paddingBottom: sharedPaddingBottom,
    },

    content: {
        flex: 1,
    },

    box: {
        flexDirection: 'row',
        flexWrap: 'nowrap',
        justifyContent: 'center',
        alignItems: 'center',
        columnGap: s(8),
        marginBottom: s(8),
    },

    circle: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        columnGap: s(2),
    },

    yellowCircle: {
        width: s(10),
        height: s(10),
        borderRadius: s(5),
        backgroundColor: AppColors.yellow,
    },

    blueCircle: {
        width: s(10),
        height: s(10),
        borderRadius: s(5),
        backgroundColor: AppColors.blue,
    },
    redCircle: {
        width: s(10),
        height: s(10),
        borderRadius: s(5),
        backgroundColor: AppColors.red,
    },

    errorBox: {
        marginBottom: s(10),
        padding: s(10),
        borderRadius: s(8),
        backgroundColor: AppColors.lightGray,
        alignItems: 'center',
        rowGap: s(8),
    },

    errorText: {
        textAlign: 'center',
        color: AppColors.second,
    },

    retryButton: {
        borderRadius: s(6),
        backgroundColor: AppColors.primary,
    },

    listContainer: {
        flex: 1,
        paddingTop: s(8),
    },

    listTitleRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: s(12),
    },
    todayStyle:{
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center'
    },

    listTitle: {
        fontSize: s(16),
        color: AppColors.second,
    },

    listDate: {
        marginTop: s(3),
        fontSize: s(12),
        color: AppColors.medGray,
    },

    listContent: {
        paddingBottom: s(130),
        flexGrow: 1,
    },

    card: {
        padding: 0,
        backgroundColor: AppColors.lightGray,
        marginBottom: s(9),
        borderRadius: s(9),
        overflow: 'hidden',
    },

    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: AppColors.disabledGray,
        padding: s(8),
        gap: s(8),
    },

    customerText: {
        fontSize: s(13),
        flex: 1,
    },

    jobIdText: {
        fontSize: s(12),
    },

    cardBody: {
        gap: s(10),
        padding: s(8),
    },

    cardBodyItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },

    cardBodyRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(3),
        flexShrink: 1,
    },

    footer: {
        paddingVertical: s(8),
        paddingHorizontal: s(18),
    },

    metaText: {
        color: '#475569',
        fontSize: s(12),
        flexShrink: 1,
    },

    detailButton: {
        width: '100%',
        borderRadius: s(6),
        backgroundColor: AppColors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        padding: s(8),
    },

    detailButtonText: {
        fontSize: s(13),
        color: AppColors.white,
    },

    emptyCard: {
        padding: s(16),
        backgroundColor: AppColors.white,
        borderRadius: s(12),
        alignItems: 'center',
        marginTop: s(10),
    },

    emptyText: {
        color: AppColors.second,
        fontSize: s(15),
    },

    containerTwo: {
        position: 'absolute',
        left: 0,
        zIndex: 999,
        bottom: s(100),

        flexDirection: 'row',
        alignItems: 'center',

        width: s(90),
        height: s(48),

        paddingHorizontal: s(8),

        backgroundColor: '#ffffff',

        borderTopRightRadius: s(32),
        borderBottomRightRadius: s(32),

        shadowColor: '#000000',
        shadowOffset: {
            width: 0,
            height: 7,
        },
        shadowOpacity: 0.22,
        shadowRadius: 10,

        elevation: 12,
    },

    button: {
        width: s(38),
        height: s(38),
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: s(19),
    },

    activeButton: {
        backgroundColor: AppColors.primary,
        shadowColor: AppColors.third,
        shadowOffset: {
            width: 0,
            height: 4,
        },
        shadowOpacity: 0.28,
        shadowRadius: 4,
        elevation: 4,
    },

    pressed: {
        opacity: 0.75,
    },
});