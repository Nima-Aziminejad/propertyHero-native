import React, {useCallback, useEffect, useMemo, useRef, useState,} from 'react';
import {AppState, StyleSheet, View,} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {s} from 'react-native-size-matters';

import CustomerAgendaCalendar from '../../components/calender/CustomerAgendaCalendar';
import AppText from '../../components/texts/AppText';
import AppButton from '../../components/buttons/AppButton';
import {customerApi} from '../../api';
import {sharedPaddingBottom, sharedPaddingHorizontal, sharedPaddingTop,} from '../../styles/sharedStyles';
import {AppColors} from '../../styles/colors';

const REFRESH_INTERVAL = 21600000;

const pad = (number) => (
    Number(number) < 10
        ? `0${Number(number)}`
        : `${Number(number)}`
);

const ymKey = (year, month) => (
    `${Number(year)}-${pad(month)}`
);

const getCurrentYM = () => {
    const date = new Date();
    return ymKey(date.getFullYear(), date.getMonth() + 1);
};

const initialYM = getCurrentYM();

const LegendItem = ({color, label}) => (
    <View style={styles.legendItem}>
        <View style={[styles.legendDot, {backgroundColor: color}]} />
        <AppText variant="medium" style={styles.legendText}>
            {label}
        </AppText>
    </View>
);

const CustomerHome = () => {
    const [monthCache, setMonthCache] = useState({});
    const [activeYM, setActiveYM] = useState(initialYM);
    const [loadingMonths, setLoadingMonths] = useState({});
    const [error, setError] = useState(null);

    const monthCacheRef = useRef({});
    const activeYMRef = useRef(initialYM);
    const pendingMonthsRef = useRef(new Set());
    const abortControllersRef = useRef(new Map());
    const requestVersionsRef = useRef(new Map());
    const isScreenFocusedRef = useRef(false);
    const appStateRef = useRef(AppState.currentState);

    const saveMonthItems = useCallback((key, items) => {
        setMonthCache((currentCache) => {
            const nextCache = {
                ...currentCache,
                [key]: Array.isArray(items) ? items : [],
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

        const key = ymKey(numericYear, numericMonth);

        if (activateMonth) {
            activeYMRef.current = key;
            setActiveYM(key);
        }

        setError(null);

        const isCached = Object.prototype.hasOwnProperty.call(
            monthCacheRef.current,
            key
        );

        if (isCached && !forceRefresh) {
            return;
        }

        if (pendingMonthsRef.current.has(key)) {
            return;
        }

        const requestVersion = (requestVersionsRef.current.get(key) || 0) + 1;
        requestVersionsRef.current.set(key, requestVersion);

        const controller = new AbortController();

        pendingMonthsRef.current.add(key);
        abortControllersRef.current.set(key, controller);
        setMonthLoading(key, true);

        try {
            const result = await customerApi.calendar({
                year: numericYear,
                month: numericMonth,
                signal: controller.signal,
            });

            if (requestVersionsRef.current.get(key) !== requestVersion) {
                return;
            }

            saveMonthItems(key, result?.items ?? []);
        } catch (requestError) {
            if (requestError?.code === 'REQUEST_ABORTED' || requestError?.name === 'AbortError' || requestError?.name === 'CanceledError') {
                return;
            }

            if (requestError?.status === 404 || requestError?.status === 204) {
                saveMonthItems(key, []);
                setError(null);
                return;
            }

            console.error(
                'Failed to fetch customer calendar:',
                requestError?.data || requestError?.message || requestError
            );

            if (requestError?.status === 401) {
                setError('Your session has expired. Please log in again.');
                return;
            }

            if (requestError?.status === 403) {
                setError('You do not have permission to view these bookings.');
                return;
            }

            setError(
                requestError?.message ||
                'Unable to load your calendar. Check your connection and try again.'
            );
        } finally {
            const storedController = abortControllersRef.current.get(key);

            if (storedController === controller) {
                pendingMonthsRef.current.delete(key);
                abortControllersRef.current.delete(key);
                setMonthLoading(key, false);
            }
        }
    }, [saveMonthItems, setMonthLoading]);

    const handleNeedMonth = useCallback((year, month, forceRefresh = false) => (
        loadMonth({year, month, forceRefresh, activateMonth: true,})
    ), [loadMonth]);

    const refreshVisibleData = useCallback(() => {
        const [year, month] = activeYMRef.current.split('-').map(Number);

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
        const key = ymKey(currentYear, currentMonth);

        activeYMRef.current = key;
        setActiveYM(key);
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

                for (const controller of abortControllersRef.current.values()) {
                    controller.abort();
                }

                abortControllersRef.current.clear();
                pendingMonthsRef.current.clear();
                setLoadingMonths({});
            };
        }, [resetToCurrentMonth])
    );

    useEffect(() => {
        const subscription = AppState.addEventListener('change', (nextAppState) => {
            const previousState = appStateRef.current;
            const wasInactive = previousState === 'background' || previousState === 'inactive';
            const isNowActive = nextAppState === 'active';

            appStateRef.current = nextAppState;

            if (wasInactive && isNowActive && isScreenFocusedRef.current) {
                refreshVisibleData();
            }
        });

        return () => subscription.remove();
    }, [refreshVisibleData]);

    useEffect(() => {
        const intervalId = setInterval(() => {
            if (isScreenFocusedRef.current) {
                refreshVisibleData();
            }
        }, REFRESH_INTERVAL);

        return () => clearInterval(intervalId);
    }, [refreshVisibleData]);

    const calendarItems = useMemo(() => (
        monthCache[activeYM] ?? []
    ), [monthCache, activeYM]);

    const calendarLoading = Boolean(loadingMonths[activeYM]);

    return (
        <View style={styles.container}>
            <View style={styles.legendBox}>
                <LegendItem color={AppColors.darkGray} label="Unassigned" />
                <LegendItem color={AppColors.blue} label="Scheduled" />
                <LegendItem color={AppColors.green} label="Completed" />
                <LegendItem color={AppColors.yellow} label="Missed" />
                <LegendItem color={AppColors.red} label="Cancelled" />
            </View>

            <CustomerAgendaCalendar
                items={calendarItems}
                activeYM={activeYM}
                edgePadding={sharedPaddingHorizontal}
                loading={calendarLoading}
                onNeedMonth={handleNeedMonth}
            />
        </View>
    );
};

export default CustomerHome;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: sharedPaddingHorizontal,
        paddingTop: sharedPaddingTop,
        paddingBottom: sharedPaddingBottom,
        backgroundColor: AppColors.white,
    },
    legendBox: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: s(10),
        marginBottom: s(10),
        paddingHorizontal: s(14)
    },
    legendItem: {
        width: '30%',
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(5),
    },
    legendDot: {
        width: s(9),
        height: s(9),
        borderRadius: s(5),
    },
    legendText: {
        fontSize: s(11),
        color: AppColors.medGray,
    },
    errorBox: {
        marginBottom: s(10),
        padding: s(12),
        borderRadius: s(10),
        backgroundColor: '#FFF1F1',
        gap: s(10),
    },
    errorText: {
        fontSize: s(12),
        color: AppColors.red,
    },
});