import React, {
    useMemo,
    useState,
    useCallback,
    useRef,
    useEffect,
} from 'react';

import {
    View,
    StyleSheet,
    ActivityIndicator,
    TouchableOpacity,
    FlatList,
} from 'react-native';

import {Ionicons} from '@expo/vector-icons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import EvilIcons from '@expo/vector-icons/EvilIcons';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import {
    ExpandableCalendar,
    CalendarProvider,
} from 'react-native-calendars';

import {s} from 'react-native-size-matters';
import {useNavigation} from '@react-navigation/native';

import {AppColors} from '../../styles/colors';
import AppText from '../texts/AppText';
import {formatPrettyDate} from '../../utils/dateUtils';

const UPCOMING_COLOR = AppColors.blue;
const COMPLETED_COLOR = AppColors.yellow;
const INCOMPLETE_COLOR = AppColors.red;

const pad2 = (number) => (
    Number(number) < 10
        ? `0${Number(number)}`
        : `${Number(number)}`
);

const todayLocal = () => {
    const date = new Date();

    return [
        date.getFullYear(),
        pad2(date.getMonth() + 1),
        pad2(date.getDate()),
    ].join('-');
};

const normalizeYMD = (input) => {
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
            return `${year}-${pad2(month)}-${pad2(day)}`;
        }
    }

    const date = new Date(input);

    if (Number.isNaN(date.getTime())) {
        return null;
    }

    return [
        date.getFullYear(),
        pad2(date.getMonth() + 1),
        pad2(date.getDate()),
    ].join('-');
};

const makeDots = (
    count,
    color,
    prefix
) => (
    Array.from(
        {length: count},
        (_, index) => ({
            key: `${prefix}${index}`,
            color,
        })
    )
);

const buildMarkedDates = (
    jobs,
    selectedDate
) => {
    const selected = normalizeYMD(selectedDate);
    const countsByDate = Object.create(null);

    for (const job of jobs || []) {
        const dateKey = normalizeYMD(job?.date);

        if (!dateKey) {
            continue;
        }

        const status = String(
            job?.status || 'upcoming'
        ).toLowerCase();

        if (!countsByDate[dateKey]) {
            countsByDate[dateKey] = {
                upcoming: 0,
                completed: 0,
                incomplete: 0,
            };
        }

        if (status === 'completed') {
            countsByDate[dateKey].completed += 1;
        } else if (status === 'incomplete') {
            countsByDate[dateKey].incomplete += 1;
        } else {
            countsByDate[dateKey].upcoming += 1;
        }
    }

    const marked = {};

    for (
        const [
            date,
            {
                upcoming,
                completed,
                incomplete,
            },
        ] of Object.entries(countsByDate)
        ) {
        marked[date] = {
            dots: [
                ...makeDots(
                    upcoming,
                    UPCOMING_COLOR,
                    `${date}-upcoming-`
                ),
                ...makeDots(
                    completed,
                    COMPLETED_COLOR,
                    `${date}-completed-`
                ),
                ...makeDots(
                    incomplete,
                    INCOMPLETE_COLOR,
                    `${date}-incomplete-`
                ),
            ],
            selected: selected === date,
            selectedColor: AppColors.lightGray,
        };
    }

    if (selected && !marked[selected]) {
        marked[selected] = {
            dots: [],
            selected: true,
            selectedColor: AppColors.lightGray,
        };
    }

    return marked;
};

const parseMonthFromRNCalendars = (event) => {
    if (!event) {
        return null;
    }

    const year =
        Number(event.year) ||
        Number(event.dateString?.slice(0, 4));

    const month =
        Number(event.month) ||
        Number(event.dateString?.slice(5, 7));

    if (
        !Number.isInteger(year) ||
        !Number.isInteger(month) ||
        month < 1 ||
        month > 12
    ) {
        return null;
    }

    return {
        year,
        month,
    };
};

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
                    Job Id: {item.id}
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
                            {item.dateLabel}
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
                        {
                            item.type === 'One-time' ? (
                                <MaterialCommunityIcons name="numeric-1-circle-outline" size={20} />
                            ) : (
                                <MaterialCommunityIcons name="repeat" size={20} />
                            )
                        }
                        <AppText
                            variant="medium"
                            style={styles.metaText}
                        >
                            {item.type || 'Not specified'}
                        </AppText>
                    </View>
                    <View style={styles.cardBodyItem}>
                        <View style={styles.cardBodyRow}>
                            {
                                item.assignment_type === 'Individual' ? (
                                    <MaterialCommunityIcons name="account-outline" size={24} />
                                ) : (
                                    <MaterialCommunityIcons name="account-group-outline" size={24} />
                                )
                            }
                            <AppText
                                variant="medium"
                                style={styles.metaText}
                            >
                                {item.assignment_type}
                            </AppText>
                        </View>
                    </View>
                </View>

                <View style={styles.cardBodyItem}>
                    <View style={styles.cardBodyRowTwo}>
                        <EvilIcons
                            name="location"
                            size={22}
                            color="black"
                        />

                        <AppText
                            variant="medium"
                            style={styles.metaText}
                        >
                            {item.address ||
                                'Address not available'}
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
                You have no booking for the selected date
            </AppText>
        </View>
    );
});

const AgendaListCalender = ({
                                jobs = [],
                                activeYM,
                                edgePadding = 0,
                                loading = false,
                                onNeedMonth,
                            }) => {
    const navigation = useNavigation();

    const [selectedDate, setSelectedDate] = useState(
        todayLocal()
    );

    const calendarRef = useRef(null);
    const isCalendarOpenRef = useRef(true);
    const lastRequestedMonthRef = useRef(null);

    const openCalendar = useCallback(() => {
        if (isCalendarOpenRef.current) {
            return;
        }

        calendarRef.current?.toggleCalendarPosition();
    }, []);

    const closeCalendar = useCallback(() => {
        if (!isCalendarOpenRef.current) {
            return;
        }

        calendarRef.current?.toggleCalendarPosition();
    }, []);

    const handleCalendarToggled = useCallback(
        (isOpen) => {
            isCalendarOpenRef.current = isOpen;
        },
        []
    );
    useEffect(() => {
        if (!activeYM) {
            return;
        }

        const today = todayLocal();
        const todayYM = today.slice(0, 7);

        const nextSelectedDate =
            activeYM === todayYM
                ? today
                : `${activeYM}-01`;

        setSelectedDate((currentDate) => {
            if (currentDate?.slice(0, 7) === activeYM) {
                return currentDate;
            }

            return nextSelectedDate;
        });
    }, [activeYM]);

    const markedDates = useMemo(() => {
        return buildMarkedDates(
            jobs,
            selectedDate
        );
    }, [
        jobs,
        selectedDate,
    ]);

    const jobsForSelectedDate = useMemo(() => {
        const dateKey = normalizeYMD(selectedDate);

        return (jobs || [])
            .filter((job) => (
                normalizeYMD(job?.date) === dateKey
            ))
            .map((job) => ({
                id: String(job.jobId || job.id),
                customer:
                    job.customer ||
                    '(No customer)',
                date: job.date,
                time: job.time,
                dateLabel:
                    formatPrettyDate(job.date),
                type: job.type,
                address: job.address,
                status: job.status,
                raw: job,
                assignment_type: job.assignment_type
            }));
    }, [
        jobs,
        selectedDate,
    ]);

    const handleViewDetail = useCallback(
        (item) => {
            const jobId =
                item?.raw?.jobId ||
                item?.raw?.id ||
                item?.id;

            if (
                !jobId ||
                jobId === '__empty__'
            ) {
                return;
            }

            navigation.navigate(
                'BookingDetails',
                {
                    jobId,
                }
            );
        },
        [navigation]
    );

    const renderItem = useCallback(
        ({item}) => (
            <ItemCard
                item={item}
                onViewDetail={handleViewDetail}
            />
        ),
        [handleViewDetail]
    );

    const keyExtractor = useCallback((item) => {
        return String(item.id);
    }, []);

    const requestMonth = useCallback(
        (event) => {
            const parsed =
                parseMonthFromRNCalendars(event);

            if (
                !parsed ||
                typeof onNeedMonth !== 'function'
            ) {
                return;
            }

            const key =
                `${parsed.year}-${pad2(parsed.month)}`;

            if (
                lastRequestedMonthRef.current === key
            ) {
                return;
            }

            lastRequestedMonthRef.current = key;

            /*
             * Do not force refresh during normal navigation.
             * The parent cache handles already-loaded months.
             */
            onNeedMonth(
                parsed.year,
                parsed.month,
                false
            );
        },
        [onNeedMonth]
    );

    const handleMonthChange = useCallback(
        (event) => {
            requestMonth(event);
        },
        [requestMonth]
    );

    const handleDayPress = useCallback(
        (day) => {
            const nextDate =
                normalizeYMD(day?.dateString);

            if (!nextDate) {
                return;
            }

            setSelectedDate(nextDate);

            requestAnimationFrame(() => {
                closeCalendar();
            });
        },
        [closeCalendar]
    );

    const handleDateChanged = useCallback(
        (date) => {
            const normalizedDate =
                normalizeYMD(date);

            if (!normalizedDate) {
                return;
            }

            setSelectedDate((currentDate) => (
                currentDate === normalizedDate
                    ? currentDate
                    : normalizedDate
            ));
        },
        []
    );

    const handlePreviousMonth = useCallback(
        (subtractMonth) => {
            openCalendar();
            subtractMonth();
        },
        [openCalendar]
    );

    const handleNextMonth = useCallback(
        (addMonth) => {
            openCalendar();
            addMonth();
        },
        [openCalendar]
    );

    const renderArrow = useCallback(
        (direction) => {
            return (
                <View style={styles.arrowButton}>
                    <Ionicons
                        name={
                            direction === 'left'
                                ? 'chevron-back'
                                : 'chevron-forward'
                        }
                        size={21}
                        color="#1A2B6B"
                    />
                </View>
            );
        },
        []
    );

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator
                    size="large"
                    color={AppColors.primary}
                />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <CalendarProvider
                key={activeYM}
                date={selectedDate}
                onDateChanged={handleDateChanged}
            >
                <View style={styles.flex}>
                    <ExpandableCalendar
                        ref={calendarRef}
                        initialPosition={
                            ExpandableCalendar
                                .positions
                                .OPEN
                        }
                        closeOnDayPress={false}
                        onDayPress={handleDayPress}
                        onCalendarToggled={
                            handleCalendarToggled
                        }
                        firstDay={1}
                        allowShadow={false}
                        disablePan={false}
                        hideKnob={false}
                        disableWeekScroll
                        markingType="multi-dot"
                        markedDates={markedDates}
                        style={{
                            marginHorizontal:
                                -edgePadding,
                        }}
                        pastScrollRange={24}
                        futureScrollRange={24}
                        onMonthChange={
                            handleMonthChange
                        }
                        onPressArrowLeft={
                            handlePreviousMonth
                        }
                        onPressArrowRight={
                            handleNextMonth
                        }
                        renderArrow={renderArrow}
                        theme={{
                            'stylesheet.day.basic': {
                                selected: {
                                    backgroundColor:
                                        '#E9F0FF',
                                    borderRadius: 10,
                                    paddingHorizontal: 4,
                                },
                                selectedText: {
                                    color: '#1A2B6B',
                                    fontWeight: '700',
                                },
                            },
                            dayTextColor: '#203040',
                            textDayFontSize: 16,
                            textDayHeaderFontSize: 15,
                            textDayFontWeight: '500',
                            monthTextColor: '#203040',
                            textMonthFontWeight: '700',
                        }}
                    />

                    <FlatList
                        data={jobsForSelectedDate}
                        renderItem={renderItem}
                        keyExtractor={keyExtractor}

                        ListEmptyComponent={<EmptyCard />}

                        initialNumToRender={4}
                        maxToRenderPerBatch={4}
                        updateCellsBatchingPeriod={80}
                        windowSize={5}
                        removeClippedSubviews={true}

                        showsVerticalScrollIndicator={false}
                        style={styles.flex}
                        contentContainerStyle={[
                            styles.agendaContent,
                            jobsForSelectedDate.length === 0 &&
                            styles.emptyListContent,
                        ]}
                    />
                </View>
            </CalendarProvider>
        </View>
    );
};

export default React.memo(AgendaListCalender);

const styles = StyleSheet.create({
    flex: {
        flex: 1,
    },

    container: {
        flex: 1,
        paddingHorizontal: 0,
    },

    loadingContainer: {
        marginTop: s(50),
        alignItems: 'center',
        justifyContent: 'center',
    },

    loadingText: {
        marginTop: s(12),
        color: AppColors.second,
    },

    arrowButton: {
        borderRadius: s(12),
        padding: 0,
        marginHorizontal: 0,
        alignItems: 'center',
        justifyContent: 'center',
    },

    agendaContent: {
        paddingBottom: s(130),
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
        flexDirection: 'column',
        justifyContent: 'flex-start',
        alignItems: 'stretch',
        gap: s(10),
        padding: s(5),
    },

    cardBodyItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },

    cardBodyRow: {
        flexDirection: 'row',
        justifyContent: 'flex-start',
        alignItems: 'center',
        gap: s(2),
        flexShrink: 1,
    },
    cardBodyRowTwo:{
        flexDirection: 'row',
        justifyContent: 'flex-start',
        alignItems: 'flex-start',
        gap: s(2),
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
        padding: s(10),
        backgroundColor: AppColors.white,
        marginBottom: s(8),
        borderRadius: s(12),
        alignItems: 'center',
    },

    emptyText: {
        color: AppColors.second,
        fontSize: s(13),
    },
    emptyListContent: {
        flexGrow: 1,
    },
});