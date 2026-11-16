import React, {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import {
    ActivityIndicator,
    FlatList,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';
import {
    CalendarProvider,
    ExpandableCalendar,
} from 'react-native-calendars';
import {
    Ionicons,
    MaterialCommunityIcons,
    MaterialIcons,
} from '@expo/vector-icons';
import {s} from 'react-native-size-matters';
import {useNavigation} from '@react-navigation/native';

import AppText from '../texts/AppText';
import {AppColors} from '../../styles/colors';
import {formatPrettyDate} from '../../utils/dateUtils';

const COLORS = {
    unassigned: '#7A7A7A',
    upcoming: AppColors.blue,
    completed: '#3C9D5B',
    incomplete: AppColors.yellow,
    cancelled: AppColors.red,
};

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
    const direct = rawValue.match(/^(\d{4})-(\d{2})-(\d{2})/);

    if (direct) {
        return `${direct[1]}-${direct[2]}-${direct[3]}`;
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

const parseMonthFromRNCalendars = (event) => {
    if (!event) {
        return null;
    }

    const year = Number(event.year) || Number(event.dateString?.slice(0, 4));
    const month = Number(event.month) || Number(event.dateString?.slice(5, 7));

    if (
        !Number.isInteger(year) ||
        !Number.isInteger(month) ||
        month < 1 ||
        month > 12
    ) {
        return null;
    }

    return {year, month};
};

const makeDots = (count, color, prefix) => (
    Array.from({length: count}, (_, index) => ({
        key: `${prefix}${index}`,
        color,
    }))
);

const getStatusKey = (item) => {
    if (item?.calendarStatus) {
        return item.calendarStatus;
    }

    if (item?.itemType === 'booking' || item?.item_type === 'booking') {
        return 'unassigned';
    }

    const status = String(item?.status || '').toLowerCase();

    if (status === 'completed') {
        return 'completed';
    }

    if (status === 'cancel' || status === 'cancelled') {
        return 'cancelled';
    }

    if (status === 'in-progress' && item?.is_past_job) {
        return 'incomplete';
    }

    return 'upcoming';
};

const buildMarkedDates = (items, selectedDate) => {
    const selected = normalizeYMD(selectedDate);
    const countsByDate = Object.create(null);

    for (const item of items || []) {
        const dateKey = normalizeYMD(item?.date);

        if (!dateKey) {
            continue;
        }

        if (!countsByDate[dateKey]) {
            countsByDate[dateKey] = {
                unassigned: 0,
                upcoming: 0,
                completed: 0,
                incomplete: 0,
                cancelled: 0,
            };
        }

        const statusKey = getStatusKey(item);
        countsByDate[dateKey][statusKey] += 1;
    }

    const marked = {};

    for (const [date, counts] of Object.entries(countsByDate)) {
        marked[date] = {
            dots: [
                ...makeDots(counts.unassigned, COLORS.unassigned, `${date}-unassigned-`),
                ...makeDots(counts.upcoming, COLORS.upcoming, `${date}-upcoming-`),
                ...makeDots(counts.completed, COLORS.completed, `${date}-completed-`),
                ...makeDots(counts.incomplete, COLORS.incomplete, `${date}-incomplete-`),
                ...makeDots(counts.cancelled, COLORS.cancelled, `${date}-cancelled-`),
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

const ItemCard = React.memo(function ItemCard({item, onViewDetail}) {
    const isBooking = item.itemType === 'booking';
    const isTeam = String(item.providerType || '').toLowerCase().includes('team');

    return (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <View style={styles.headerTitleWrap}>
                    <AppText variant="bold" style={styles.titleText}>
                        {item.title || 'Cleaning Service'}
                    </AppText>

                    <AppText variant="medium" style={styles.referenceText}>
                        {item.reference_number
                            ? `Ref: ${item.reference_number}`
                            : isBooking
                                ? `Booking #${item.bookingId}`
                                : `Job #${item.jobId}`}
                    </AppText>
                </View>

                <View style={[
                    styles.statusPill,
                    {backgroundColor: COLORS[getStatusKey(item)] || COLORS.upcoming},
                ]}>
                    <AppText variant="bold" style={styles.statusPillText}>
                        {item.status_label || (isBooking ? 'Awaiting assignment' : 'Scheduled')}
                    </AppText>
                </View>
            </View>

            <View style={styles.cardBody}>
                <View style={styles.twoColumnRow}>
                    <View style={styles.metaRow}>
                        <Ionicons name="calendar-outline" size={19} color={AppColors.black} />
                        <AppText variant="medium" style={styles.metaText}>
                            {formatPrettyDate(item.date)}
                        </AppText>
                    </View>

                    <View style={styles.metaRow}>
                        <MaterialIcons name="access-time" size={19} color={AppColors.black} />
                        <AppText variant="medium" style={styles.metaText}>
                            {item.time || 'Not specified'}
                        </AppText>
                    </View>
                </View>

                <View style={styles.twoColumnRow}>
                    <View style={styles.metaRow}>
                        <MaterialCommunityIcons
                            name={item.type === 'One-time' ? 'numeric-1-circle-outline' : 'repeat'}
                            size={20}
                            color={AppColors.black}
                        />
                        <AppText variant="medium" style={styles.metaText}>
                            {item.type || 'Not specified'}
                        </AppText>
                    </View>

                    <View style={styles.metaRow}>
                        <MaterialCommunityIcons
                            name={isBooking ? 'account-clock-outline' : isTeam ? 'account-group-outline' : 'account-outline'}
                            size={21}
                            color={AppColors.black}
                        />
                        <AppText variant="medium" style={styles.metaText} numberOfLines={1}>
                            {isBooking
                                ? 'Unassigned'
                                : item.providerName || item.assignment_type || 'Provider'}
                        </AppText>
                    </View>
                </View>

                <View style={styles.metaRowWide}>
                    <Ionicons name="location-outline" size={20} color={AppColors.black} />
                    <AppText variant="medium" style={styles.metaTextWide}>
                        {item.address || 'Address not available'}
                    </AppText>
                </View>

                {!isBooking && item.session_number ? (
                    <View style={styles.metaRowWide}>
                        <MaterialCommunityIcons name="counter" size={20} color={AppColors.black} />
                        <AppText variant="medium" style={styles.metaTextWide}>
                            Session {item.session_number}
                            {item.number_of_session ? ` of ${item.number_of_session}` : ''}
                        </AppText>
                    </View>
                ) : null}
            </View>

            <View style={styles.footer}>
                <TouchableOpacity
                    onPress={() => onViewDetail(item)}
                    style={styles.detailButton}
                    activeOpacity={0.8}
                >
                    <AppText variant="bold" style={styles.detailButtonText}>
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
            <AppText variant="medium" style={styles.emptyText}>
                No bookings or service jobs for this date.
            </AppText>
        </View>
    );
});

const CustomerAgendaCalendar = ({
    items = [],
    activeYM,
    edgePadding = 0,
    loading = false,
    onNeedMonth,
}) => {
    const navigation = useNavigation();
    const [selectedDate, setSelectedDate] = useState(todayLocal());

    const calendarRef = useRef(null);
    const isCalendarOpenRef = useRef(true);
    const lastRequestedMonthRef = useRef(null);

    const openCalendar = useCallback(() => {
        if (!isCalendarOpenRef.current) {
            calendarRef.current?.toggleCalendarPosition();
        }
    }, []);

    const closeCalendar = useCallback(() => {
        if (isCalendarOpenRef.current) {
            calendarRef.current?.toggleCalendarPosition();
        }
    }, []);

    useEffect(() => {
        if (!activeYM) {
            return;
        }

        const today = todayLocal();
        const todayYM = today.slice(0, 7);
        const nextSelectedDate = activeYM === todayYM
            ? today
            : `${activeYM}-01`;

        setSelectedDate((currentDate) => (
            currentDate?.slice(0, 7) === activeYM
                ? currentDate
                : nextSelectedDate
        ));
    }, [activeYM]);

    const markedDates = useMemo(() => (
        buildMarkedDates(items, selectedDate)
    ), [items, selectedDate]);

    const itemsForSelectedDate = useMemo(() => {
        const dateKey = normalizeYMD(selectedDate);

        return (items || [])
            .filter((item) => normalizeYMD(item?.date) === dateKey)
            .sort((a, b) => String(a?.time || '').localeCompare(String(b?.time || '')));
    }, [items, selectedDate]);

    const handleViewDetail = useCallback((item) => {
        if (item?.itemType === 'booking') {
            if (!item?.bookingId) {
                return;
            }

            navigation.navigate('CustomerBookingDetails', {
                bookingId: item.bookingId,
                initialItem: item,
            });
            return;
        }

        if (!item?.jobId) {
            return;
        }

        navigation.navigate('CustomerJobDetails', {
            jobId: item.jobId,
            initialItem: item,
        });
    }, [navigation]);

    const requestMonth = useCallback((event) => {
        const parsed = parseMonthFromRNCalendars(event);

        if (!parsed || typeof onNeedMonth !== 'function') {
            return;
        }

        const key = `${parsed.year}-${pad2(parsed.month)}`;

        if (lastRequestedMonthRef.current === key) {
            return;
        }

        lastRequestedMonthRef.current = key;
        onNeedMonth(parsed.year, parsed.month, false);
    }, [onNeedMonth]);

    const handleDayPress = useCallback((day) => {
        const nextDate = normalizeYMD(day?.dateString);

        if (!nextDate) {
            return;
        }

        setSelectedDate(nextDate);
        requestAnimationFrame(closeCalendar);
    }, [closeCalendar]);

    const renderItem = useCallback(({item}) => (
        <ItemCard
            item={item}
            onViewDetail={handleViewDetail}
        />
    ), [handleViewDetail]);

    const keyExtractor = useCallback((item, index) => (
        String(item?.calendarId || item?.calendar_id || `${item?.itemType || 'item'}-${item?.id || index}`)
    ), []);

    const renderArrow = useCallback((direction) => (
        <View style={styles.arrowButton}>
            <Ionicons
                name={direction === 'left' ? 'chevron-back' : 'chevron-forward'}
                size={21}
                color={AppColors.second}
            />
        </View>
    ), []);

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={AppColors.primary} />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <CalendarProvider
                key={activeYM}
                date={selectedDate}
                onDateChanged={(date) => {
                    const normalized = normalizeYMD(date);
                    if (normalized) {
                        setSelectedDate(normalized);
                    }
                }}
            >
                <View style={styles.flex}>
                    <ExpandableCalendar
                        ref={calendarRef}
                        initialPosition={ExpandableCalendar.positions.OPEN}
                        closeOnDayPress={false}
                        onCalendarToggled={(isOpen) => {
                            isCalendarOpenRef.current = isOpen;
                        }}
                        onDayPress={handleDayPress}
                        allowShadow={false}
                        disablePan={false}
                        hideKnob={false}
                        disableWeekScroll
                        markingType="multi-dot"
                        markedDates={markedDates}
                        style={{marginHorizontal: -edgePadding}}
                        pastScrollRange={24}
                        futureScrollRange={24}
                        onMonthChange={requestMonth}
                        onPressArrowLeft={(subtractMonth) => {
                            openCalendar();
                            subtractMonth();
                        }}
                        onPressArrowRight={(addMonth) => {
                            openCalendar();
                            addMonth();
                        }}
                        renderArrow={renderArrow}
                        theme={{
                            dayTextColor: '#203040',
                            textDayFontSize: 16,
                            textDayHeaderFontSize: 15,
                            textDayFontWeight: '500',
                            monthTextColor: '#203040',
                            textMonthFontWeight: '700',
                        }}
                    />

                    <FlatList
                        data={itemsForSelectedDate}
                        renderItem={renderItem}
                        keyExtractor={keyExtractor}
                        ListEmptyComponent={<EmptyCard />}
                        initialNumToRender={4}
                        maxToRenderPerBatch={4}
                        updateCellsBatchingPeriod={80}
                        windowSize={5}
                        removeClippedSubviews
                        showsVerticalScrollIndicator={false}
                        style={styles.flex}
                        contentContainerStyle={[
                            styles.agendaContent,
                            itemsForSelectedDate.length === 0 && styles.emptyListContent,
                        ]}
                    />
                </View>
            </CalendarProvider>
        </View>
    );
};

export default React.memo(CustomerAgendaCalendar);

const styles = StyleSheet.create({
    flex: {
        flex: 1,
    },
    container: {
        flex: 1,
    },
    loadingContainer: {
        flex: 1,
        minHeight: s(260),
        alignItems: 'center',
        justifyContent: 'center',
    },
    arrowButton: {
        borderRadius: s(12),
        alignItems: 'center',
        justifyContent: 'center',
    },
    agendaContent: {
        paddingBottom: s(130),
    },
    emptyListContent: {
        flexGrow: 1,
    },
    card: {
        backgroundColor: AppColors.lightGray,
        marginBottom: s(10),
        borderRadius: s(10),
        overflow: 'hidden',
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        gap: s(8),
        backgroundColor: AppColors.blueGray,
        padding: s(9),
    },
    headerTitleWrap: {
        flex: 1,
    },
    titleText: {
        fontSize: s(13),
        color: AppColors.second,
    },
    referenceText: {
        marginTop: s(2),
        fontSize: s(10),
        color: AppColors.medGray,
    },
    statusPill: {
        maxWidth: '46%',
        borderRadius: s(14),
        paddingHorizontal: s(8),
        paddingVertical: s(5),
    },
    statusPillText: {
        fontSize: s(9),
        color: AppColors.white,
        textAlign: 'center',
    },
    cardBody: {
        padding: s(10),
        gap: s(9),
    },
    twoColumnRow: {
        flexDirection: 'row',
        gap: s(10),
    },
    metaRow: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(6),
        minWidth: 0,
    },
    metaRowWide: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: s(6),
    },
    metaText: {
        flex: 1,
        fontSize: s(11),
        color: AppColors.black,
    },
    metaTextWide: {
        flex: 1,
        fontSize: s(11),
        lineHeight: s(16),
    },
    footer: {
        paddingHorizontal: s(10),
        paddingBottom: s(10),
    },
    detailButton: {
        backgroundColor: AppColors.second,
        borderRadius: s(7),
        paddingVertical: s(9),
        alignItems: 'center',
        justifyContent: 'center',
    },
    detailButtonText: {
        color: AppColors.white,
        fontSize: s(12),
    },
    emptyCard: {
        marginTop: s(16),
        padding: s(18),
        borderRadius: s(10),
        backgroundColor: AppColors.lightGray,
        alignItems: 'center',
    },
    emptyText: {
        fontSize: s(12),
        color: AppColors.medGray,
        textAlign: 'center',
    },
});
