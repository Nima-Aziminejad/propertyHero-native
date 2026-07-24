import React, {
    useCallback,
} from 'react';

import {
    TouchableOpacity,
} from 'react-native';

import {
    useNavigation,
} from '@react-navigation/native';

import {
    Feather,
} from '@expo/vector-icons';

import {
    s,
} from 'react-native-size-matters';

import AppText from '../texts/AppText';

import {
    styles,
} from '../../styles/bookingDetailsStyles';

const BookingInsightAction = ({jobId, bookingInsight,}) => {
    const navigation = useNavigation();

    const status = bookingInsight?.status ?? 'pending';

    const canComplete = bookingInsight?.canComplete === true;

    const isCompleted = status === 'completed' || bookingInsight?.isCompleted === true;
    const canOpen = canComplete || isCompleted;
    const canStart = bookingInsight.canStart;

    const handlePress =
        useCallback(() => {
            if (!jobId || !canOpen) {
                return;
            }

            navigation.navigate(
                'BookingInsight',
                {
                    jobId,
                    bookingInsight,
                }
            );
        }, [
            navigation,
            jobId,
            bookingInsight,
            canOpen,
        ]);

    if (!canOpen || !canStart) {
        return null;
    }

    let title;
    let icon;
    switch (status) {
        case 'draft':
            title = 'Continue';
            icon = 'clipboard'
            break;

        case 'completed':
            title = 'View';
            icon = 'check-square'
            break;

        default:
            title = 'Assessment';
            icon = 'clipboard'
    }

    return (
        <TouchableOpacity
            style={styles.mediaButton}
            onPress={handlePress}
            activeOpacity={0.8}
        >
            <Feather
                name={icon}
                size={s(24)}
                color="#A7ADB3"
            />

            <AppText
                variant="bold"
                style={styles.mediaText}
            >
                {title}
            </AppText>
        </TouchableOpacity>
    );
};

export default BookingInsightAction;