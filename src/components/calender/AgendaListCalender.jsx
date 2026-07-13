import React, {
    useMemo,
    useState,
    useCallback,
    useRef,
} from 'react';

import {
    View,
    Text,
    StyleSheet,
    ActivityIndicator,
    TouchableOpacity,
} from 'react-native';

import {Ionicons} from '@expo/vector-icons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import AntDesign from '@expo/vector-icons/AntDesign';
import EvilIcons from '@expo/vector-icons/EvilIcons';

import {
    AgendaList,
    ExpandableCalendar,
    CalendarProvider,
} from 'react-native-calendars';

import {s} from 'react-native-size-matters';
import {
    useNavigation,
    useFocusEffect,
} from '@react-navigation/native';

import {AppColors} from '../../styles/colors';
import AppText from '../texts/AppText';
import {formatPrettyDate} from '../../utils/dateUtils';

const UPCOMING_COLOR = '#2F6BFF';
const COMPLETED_COLOR = '#FFB800';

const pad2 = (number) => (
    number < 10
        ? `0${number}`
        : `${number}`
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

    const parts = String(input).split('-');

    if (parts.length === 3) {
        const year = Number(parts[0]);
        const month = Number(parts[1]);
        const day = Number(parts[2]);

        if (year && month && day) {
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

        const isCompleted =
            job?.status === 'completed';

        if (!countsByDate[dateKey]) {
            countsByDate[dateKey] = {
                upcoming: 0,
                completed: 0,
            };
        }

        const statusKey = isCompleted
            ? 'completed'
            : 'upcoming';

        countsByDate[dateKey][statusKey] += 1;
    }

    const marked = {};

    for (
        const [
            date,
            {upcoming, completed},
        ]
        of Object.entries(countsByDate)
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
        event.year ||
        Number(event.dateString?.slice(0, 4));

    const month =
        event.month ||
        Number(event.dateString?.slice(5, 7));

    if (!year || !month) {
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
                    {item.customer}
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
                            {item.time}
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
                            {item.type}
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
                            {item.address}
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
            <Text style={styles.emptyText}>
                You have no booking for the selected date
            </Text>
        </View>
    );
});

const AgendaListCalender = ({
                                jobs = [],
                                edgePadding = 0,
                                loading = false,
                                onNeedMonth,
                            }) => {
    const navigation = useNavigation();

    const [selectedDate, setSelectedDate] = useState(
        todayLocal()
    );

    /*
     * ExpandableCalendar does not provide separate public
     * open() and close() methods. Its ref provides
     * toggleCalendarPosition().
     */
    const calendarRef = useRef(null);

    /*
     * The calendar starts open because initialPosition is OPEN.
     */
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

    useFocusEffect(
        useCallback(() => {
            const today = todayLocal();

            setSelectedDate(today);
            requestAnimationFrame(() => {
                openCalendar();
            });

            const [year, month] = today
                .split('-')
                .map(Number);

            if (typeof onNeedMonth === 'function') {
                onNeedMonth(year, month);
            }
        }, [
            onNeedMonth,
            openCalendar,
        ])
    );

    const markedDates = useMemo(() => {
        return buildMarkedDates(
            jobs,
            selectedDate
        );
    }, [
        jobs,
        selectedDate,
    ]);

    const itemsForSelected = useMemo(() => {
        const dateKey = normalizeYMD(selectedDate);

        const dayJobs = (jobs || []).filter((job) => {
            return normalizeYMD(job.date) === dateKey;
        });

        const data = dayJobs.length
            ? dayJobs.map((job) => ({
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
            }))
            : [
                {
                    id: '__empty__',
                    _empty: true,
                },
            ];

        return [
            {
                title: selectedDate,
                data,
            },
        ];
    }, [
        jobs,
        selectedDate,
    ]);

    const handleViewDetail = useCallback(
        (item) => {
            navigation.navigate(
                'BookingDetails',
                {
                    jobId: item.id,
                }
            );
        },
        [navigation]
    );

    const renderItem = useCallback(
        ({item}) => {
            if (item._empty) {
                return <EmptyCard />;
            }

            return (
                <ItemCard
                    item={item}
                    onViewDetail={handleViewDetail}
                />
            );
        },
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

            onNeedMonth(
                parsed.year,
                parsed.month,
                true
            );
        },
        [onNeedMonth]
    );

    const handleMonthChange = useCallback(
        (event) => {
            /*
             * Load the jobs for the newly visible month.
             */
            requestMonth(event);
        },
        [requestMonth]
    );

    const handleDayPress = useCallback(
        (day) => {
            if (!day?.dateString) {
                return;
            }

            setSelectedDate(day.dateString);

            /*
             * Collapse to week view after the user
             * explicitly selects a date.
             */
            requestAnimationFrame(() => {
                closeCalendar();
            });
        },
        [closeCalendar]
    );

    const handleDateChanged = useCallback(
        (date) => {
            /*
             * Keep CalendarProvider synchronized.
             *
             * Do not close the calendar here because this callback
             * can also run during month navigation.
             */
            setSelectedDate(date);
        },
        []
    );

    const handlePreviousMonth = useCallback(
        (subtractMonth) => {
            /*
             * Arrow navigation must always show the full month.
             */
            openCalendar();
            subtractMonth();
        },
        [openCalendar]
    );

    const handleNextMonth = useCallback(
        (addMonth) => {
            /*
             * Arrow navigation must always show the full month.
             */
            openCalendar();
            addMonth();
        },
        [openCalendar]
    );

    const renderSectionHeader = useCallback(
        () => null,
        []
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
            <View
                style={[
                    styles.containerTwo,
                ]}
            >
                <ActivityIndicator size="large" />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <CalendarProvider
                date={selectedDate}
                onDateChanged={handleDateChanged}
            >
                <View style={styles.flex}>
                    <ExpandableCalendar
                        ref={calendarRef}

                        /*
                         * Open on first render and show all
                         * days of the month.
                         */
                        initialPosition={
                            ExpandableCalendar
                                .positions
                                .OPEN
                        }

                        /*
                         * We close it ourselves in handleDayPress.
                         * This avoids accidental closing when
                         * navigation changes the provider date.
                         */
                        closeOnDayPress={false}

                        onDayPress={handleDayPress}
                        onCalendarToggled={
                            handleCalendarToggled
                        }

                        firstDay={1}
                        allowShadow={false}

                        /*
                         * Users can still pull the knob up/down.
                         */
                        disablePan={false}
                        hideKnob={false}

                        disableWeekScroll
                        markingType="multi-dot"
                        markedDates={markedDates}

                        style={{
                            marginHorizontal:
                                -edgePadding,
                        }}

                        pastScrollRange={8}
                        futureScrollRange={8}

                        onMonthChange={
                            handleMonthChange
                        }

                        /*
                         * Ensure arrow navigation first expands
                         * the calendar and then changes month.
                         */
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

                    <AgendaList
                        sections={itemsForSelected}
                        renderItem={renderItem}
                        keyExtractor={keyExtractor}
                        renderSectionHeader={
                            renderSectionHeader
                        }
                        sectionStyle={
                            styles.sectionStyle
                        }
                        initialNumToRender={4}
                        maxToRenderPerBatch={4}
                        updateCellsBatchingPeriod={80}
                        windowSize={3}
                        removeClippedSubviews={false}
                        stickySectionHeadersEnabled={
                            false
                        }
                        style={styles.flex}
                        contentContainerStyle={
                            styles.agendaContent
                        }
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
    containerTwo:{
        flex: 1,
        paddingHorizontal: 0,
        marginTop: s(50)
    },

    center: {
        alignItems: 'center',
        justifyContent: 'center',
    },

    loadingText: {
        marginTop: s(12),
    },

    arrowButton: {
        borderRadius: s(12),
        padding: 0,
        marginHorizontal: 0,
        alignItems: 'center',
        justifyContent: 'center',
    },

    sectionStyle: {
        paddingVertical: s(8),
        paddingHorizontal: s(8),
    },

    agendaContent: {
        paddingBottom: s(16),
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
});