import React from 'react';

import {View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {s} from 'react-native-size-matters';

import AppText from '../texts/AppText';
import {styles} from '../../styles/billingOverviewStyles';

const BillingEmptyState = ({
                               status,
                           }) => {
    return (
        <View
            style={styles.emptyContainer}
        >
            <View
                style={styles.emptyIcon}
            >
                <Ionicons
                    name="receipt-outline"
                    size={s(34)}
                    color="#667085"
                />
            </View>

            <AppText
                style={styles.emptyTitle}
            >
                No billing records
            </AppText>

            <AppText
                style={styles.emptyMessage}
            >
                {status === 'all'
                    ? 'You do not have any payment batches yet.'
                    : `You do not have any ${status} payment batches.`}
            </AppText>
        </View>
    );
};

export default BillingEmptyState;