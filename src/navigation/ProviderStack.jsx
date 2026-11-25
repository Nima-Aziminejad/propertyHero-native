import React from 'react';
import {Platform, StyleSheet, TouchableOpacity, View} from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

import ProviderHome from '../screens/provider/ProviderHome';
import BookingDetails from '../screens/provider/BookingDetails';
import JobMediaReview from '../screens/provider/JobMediaReview';
import BookingInsight from '../screens/provider/BookingInsight';
import HeaderMenuButton from './HeaderMenuButton';
import MenuScreenHeader from './MenuScreenHeader';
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

const RoundedProviderHome = withRoundedScreen(ProviderHome);
const RoundedBookingDetails = withRoundedScreen(BookingDetails);
const RoundedJobMediaReview = withRoundedScreen(JobMediaReview);
const RoundedBookingInsight = withRoundedScreen(BookingInsight);


const ProviderStack = ({ navigation }) => {
    return (
        <Stack.Navigator
            screenOptions={{
                headerTitleAlign: 'center',
                headerTintColor: AppColors.second,
                headerStyle: {
                    backgroundColor: AppColors.lightGray,
                },
                // Keep native header actions unframed on iOS 26+ (matches Android).
                headerLeftBackgroundVisible: false,
                headerRightBackgroundVisible: false,
                headerShadowVisible: false,
                contentStyle: {
                    backgroundColor: AppColors.lightGray,
                },
            }}
        >
            <Stack.Screen
                name="ProviderDashboard"
                component={RoundedProviderHome}
                options={() => ({
                    title: 'Dashboard',
                    ...(Platform.OS === 'ios' ? {
                        header: ({options, route, back}) => (
                            <MenuScreenHeader options={options} route={route} back={back} />
                        ),
                    } : {}),
                    headerRight: () => (
                        <TouchableOpacity onPress={() => navigation.navigate('ProviderSupport')} style={{paddingHorizontal: s(8)}} accessibilityLabel="Support tickets">
                            <Ionicons name="chatbubbles-outline" size={24} color={AppColors.second}/>
                        </TouchableOpacity>
                    ),
                    headerLeft: () => (
                        <HeaderMenuButton onPress={() => navigation.openDrawer()} />
                    ),
                })}
            />

            <Stack.Screen
                name="BookingDetails"
                component={RoundedBookingDetails}
                options={{
                    title: 'Booking Details',
                    headerBackTitleVisible: false,
                }}
            />
            <Stack.Screen
                name="JobMediaReview"
                component={RoundedJobMediaReview}
                options={{
                    title: 'Job Media',
                    headerBackTitleVisible: false,
                }}
            />
            <Stack.Screen
                name="BookingInsight"
                component={RoundedBookingInsight}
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