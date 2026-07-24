import React from 'react';
import {StyleSheet, TouchableOpacity, View} from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

import ProviderHome from '../screens/provider/ProviderHome';
import BookingDetails from '../screens/provider/BookingDetails';
import JobMediaReview from '../screens/provider/JobMediaReview';
import BookingInsight from '../screens/provider/BookingInsight';
import { AppColors } from '../styles/colors';
import { s } from 'react-native-size-matters';

const Stack = createNativeStackNavigator();
const withRoundedScreen = (Component) => {
    return function RoundedScreen(props) {
        return (
            <View style={styles.screenWrapper}>
                <View style={styles.roundedContent}>
                    <Component {...props} />
                </View>
            </View>
        );
    };
};

const ProviderStack = ({ navigation }) => {
    return (
        <Stack.Navigator
            screenOptions={{
                headerTitleAlign: 'center',
                headerTintColor: AppColors.second,

                headerStyle: {
                    backgroundColor: AppColors.lightGray,
                },

                headerShadowVisible: false,

                contentStyle: {
                    backgroundColor: AppColors.lightGray,
                },
            }}
        >
            <Stack.Screen
                name="ProviderDashboard"
                component={withRoundedScreen(ProviderHome)}
                options={{
                    title: 'Dashboard',
                    headerLeft: () => (
                        <TouchableOpacity
                            onPress={() => navigation.openDrawer()}
                            style={{
                                paddingRight: s(12),
                                paddingVertical: s(6),
                            }}
                        >
                            <Ionicons
                                name="menu"
                                size={26}
                                color={AppColors.second}
                            />
                        </TouchableOpacity>
                    ),
                }}
            />

            <Stack.Screen
                name="BookingDetails"
                component={withRoundedScreen(BookingDetails)}
                options={{
                    title: 'Booking Details',
                    headerBackTitleVisible: false,
                }}
            />
            <Stack.Screen
                name="JobMediaReview"
                component={withRoundedScreen(JobMediaReview)}
                options={{
                    title: 'Job Media',
                    headerBackTitleVisible: false,
                }}
            />
            <Stack.Screen
                name="BookingInsight"
                component={withRoundedScreen(BookingInsight)}
                options={{
                    title: 'Property Assessment',
                    headerBackTitleVisible: false,
                }}
            />
        </Stack.Navigator>
    );
};

export default ProviderStack;
const styles = StyleSheet.create({
    screenWrapper: {
        flex: 1,
        backgroundColor: AppColors.lightGray,
    },
    roundedContent: {
        flex: 1,
        backgroundColor: AppColors.white,
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        overflow: 'hidden',
    },
});