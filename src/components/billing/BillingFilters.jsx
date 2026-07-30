import React from 'react';

import {
    TouchableOpacity,
    View,
} from 'react-native';

import AppText from '../texts/AppText';
import {styles} from '../../styles/billingOverviewStyles';

const BillingFilters = ({
                            filters,
                            selectedStatus,
                            onSelect,
                        }) => {
    return (
        <View
            style={
                styles.filtersContainer
            }
        >
            {filters.map((filter) => {
                const active =
                    filter.key ===
                    selectedStatus;

                return (
                    <TouchableOpacity
                        key={filter.key}
                        activeOpacity={0.8}
                        style={[
                            styles.filterButton,

                            active &&
                            styles
                                .activeFilterButton,
                        ]}
                        onPress={() =>
                            onSelect(
                                filter.key
                            )
                        }
                    >
                        <AppText
                            style={[
                                styles.filterText,

                                active &&
                                styles
                                    .activeFilterText,
                            ]}
                        >
                            {filter.label}
                        </AppText>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
};

export default BillingFilters;