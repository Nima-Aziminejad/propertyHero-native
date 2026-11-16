import React from 'react';
import {
    Platform,
    StyleSheet,
    View,
} from 'react-native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';

import CustomerHome from "../screens/customer/CustomerHome";
import CustomerBookingDetails from '../screens/customer/CustomerBookingDetails';
import CustomerJobDetails from '../screens/customer/CustomerJobDetails';
import JobComment from '../screens/customer/JobComment';
import CustomerJobMediaReview from "../screens/customer/CustomerJobMediaReview";
import CustomerJobTickets from '../screens/customer/CustomerJobTickets';
import CustomerCreateJobTicket from '../screens/customer/CustomerCreateJobTicket';
import SupportTicketConversation from '../screens/customer/SupportTicketConversation';
import HeaderMenuButton from './HeaderMenuButton';
import MenuScreenHeader from './MenuScreenHeader';
import {AppColors} from '../styles/colors';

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

const CustomerCalendarStack = ({navigation}) => {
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
                name="CustomerCalendarHome"
                component={withRoundedScreen(CustomerHome)}
                options={{
                    title: 'Calendar',
                    ...(Platform.OS === 'ios' ? {
                        header: ({options, route, back}) => (
                            <MenuScreenHeader options={options} route={route} back={back} />
                        ),
                    } : {}),
                    headerLeft: () => (
                        <HeaderMenuButton onPress={() => navigation.openDrawer()} />
                    ),
                }}
            />

            <Stack.Screen
                name="CustomerBookingDetails"
                component={withRoundedScreen(CustomerBookingDetails)}
                options={{
                    title: 'Booking Details',
                    headerBackTitleVisible: false,
                }}
            />

            <Stack.Screen
                name="CustomerJobDetails"
                component={withRoundedScreen(CustomerJobDetails)}
                options={{
                    title: 'Job Details',
                    headerBackTitleVisible: false,
                }}
            />

            <Stack.Screen
                name="CustomerJobTickets"
                component={withRoundedScreen(CustomerJobTickets)}
                options={{title: 'Job Support Tickets'}}
            />
            <Stack.Screen
                name="CustomerCreateJobTicket"
                component={withRoundedScreen(CustomerCreateJobTicket)}
                options={{title: 'Report an Issue'}}
            />
            <Stack.Screen
                name="CustomerTicketDetails"
                component={withRoundedScreen(SupportTicketConversation)}
                options={{title: 'Support Conversation'}}
            />
            <Stack.Screen
                name="JobComment"
                component={withRoundedScreen(JobComment)}
                options={{
                    title: 'Rate Your Service',
                    headerBackTitleVisible: false,
                }}
            />
            <Stack.Screen
                name="CustomerJobMediaReview"
                component={withRoundedScreen(CustomerJobMediaReview)}
                options={{
                    title: 'Job Photos',
                }}
            />
        </Stack.Navigator>
    );
};

export default CustomerCalendarStack;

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