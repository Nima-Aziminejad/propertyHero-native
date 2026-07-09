import React,{useState, useCallback, useEffect} from 'react'
import {View, StyleSheet, Text, TouchableOpacity} from 'react-native'
import AgendaListCalender from "../../components/calender/AgendaListCalender";
import { sharedPaddingHorizontal, sharedPaddingBottom,sharedPaddingTop } from "../../styles/sharedStyles";
import {Ionicons} from "@expo/vector-icons";
import {AppColors} from "../../styles/colors";
import {s} from 'react-native-size-matters'
import AppText from "../../components/texts/AppText";

/** ===== Utilities ===== */
const pad = (n) => (n < 10 ? `0${n}` : `${n}`);
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const ymKey = (y, m) => `${y}-${pad(m)}`; // e.g. '2025-10'
const today = new Date();
const initialYM = ymKey(today.getFullYear(), today.getMonth() + 1);

const DashboardScreen = () => {
    const agendaItems =  [
        {
            jobId: '1000',
            customer: 'Nick Aziminejad',
            date: '2025-11-3',
            time: '10:30',
            type: 'Weekly',
            address: '10 Barrington Rd, Terrigal NSW 2260',
            status: 'upcoming'
        },
        {
            jobId: '1001',
            customer: 'Nick Aziminejad',
            date: '2026-7-3',
            time: '14:30',
            type: 'monthly',
            address: '10 Barrington Rd, Terrigal NSW 2260',
            status: 'completed'
        },
        {
            jobId: '1003',
            customer: 'Nick Aziminejad',
            date: '2026-7-3',
            time: '14:30',
            type: 'monthly',
            address: '10 Barrington Rd, Terrigal NSW 2260',
            status: 'completed'
        },
        {
            jobId: '1004',
            customer: 'Nick Aziminejad',
            date: '2026-7-3',
            time: '14:30',
            type: 'monthly',
            address: '10 Barrington Rd, Terrigal NSW 2260',
            status: 'completed'
        },
        {
            jobId: '1005',
            customer: 'Nick Aziminejad',
            date: '2026-7-3',
            time: '14:30',
            type: 'monthly',
            address: '10 Barrington Rd, Terrigal NSW 2260',
            status: 'completed'
        },
    ];
    const [monthCache, setMonthCache] = useState({});
    const [loading, setLoading] = useState(false);
    const [activeYM, setActiveYM] = useState(initialYM);
    const [viewMode, setViewMode] = useState('calendar');
    // Initial fetch (current month)
    useEffect(() => {
        let mounted = true;
        (async () => {
            setLoading(true);
            const [y, m] = initialYM.split("-").map(Number);
            //const data = await fetchJobsForMonthAPI(y, m);
            if (!mounted) return;
            //setMonthCache((prev) => ({ ...prev, [initialYM]: data }));
            setLoading(false);
        })();
        return () => { mounted = false; };
    }, []);
    const handleNeedMonth = useCallback(async (year, month) => {
        const key = ymKey(year, month);

        if (monthCache[key]) {
            setActiveYM(key);
            return;
        }
        setLoading(true);
        setActiveYM(key);
        // const data = await fetchJobsForMonthAPI(year, month);
        // setMonthCache((prev) => ({ ...prev, [key]: data }));
        setLoading(false);
    }, [monthCache]);
    return (
        <View style={styles.container}>
            <View style={styles.box}>
                <View>
                    <AppText variant="bold">Bookings:</AppText>
                </View>
                <View style={styles.circle}>
                    <AppText style={styles.blueCircle}></AppText>
                    <AppText variant="meduim">Upcoming</AppText>
                </View>
                <View style={styles.circle}>
                    <AppText style={styles.yellowCircle}></AppText>
                    <AppText variant="meduim">Completed</AppText>
                </View>
            </View>
            <AgendaListCalender jobs={agendaItems} edgePadding={sharedPaddingHorizontal}
                                loading={loading}                     // child shows loader when true
                                onNeedMonth={handleNeedMonth}
            />

        </View>
    )
}

export default DashboardScreen

const styles = StyleSheet.create({
    container:{
        flex: 1,
        paddingHorizontal: sharedPaddingHorizontal,
        paddingTop: sharedPaddingTop,
        paddingBottom: sharedPaddingBottom
    },
    box:{
        flexDirection: 'row',
        flexWrap: 'nowrap',
        justifyContent: 'center',
        alignItems: 'center',
        columnGap: s(8)
    },
    circle:{
        flexDirection: 'row',
        flexWrap: 'nowrap',
        justifyContent: 'center',
        alignItems: 'center',
        columnGap: s(3)
    },
    yellowCircle:{
        width: s(10),
        height: s(10),
        borderRadius: s(5),
        backgroundColor: AppColors.yellow
    },
    blueCircle: {
        width: s(10),
        height: s(10),
        borderRadius: s(5),
        backgroundColor: AppColors.blue
    }
})