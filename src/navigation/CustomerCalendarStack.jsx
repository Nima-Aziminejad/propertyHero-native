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

const RoundedCustomerHome = withRoundedScreen(CustomerHome);
const RoundedCustomerBookingDetails = withRoundedScreen(CustomerBookingDetails);
const RoundedCustomerJobDetails = withRoundedScreen(CustomerJobDetails);
const RoundedCustomerJobTickets = withRoundedScreen(CustomerJobTickets);
const RoundedCustomerCreateJobTicket = withRoundedScreen(CustomerCreateJobTicket);
const RoundedSupportTicketConversation = withRoundedScreen(SupportTicketConversation);
const RoundedJobComment = withRoundedScreen(JobComment);
const RoundedCustomerJobMediaReview = withRoundedScreen(CustomerJobMediaReview);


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
                component={RoundedCustomerHome}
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
                component={RoundedCustomerBookingDetails}
                options={{
                    title: 'Booking Details',
                    headerBackTitleVisible: false,
                }}
            />

            <Stack.Screen
                name="CustomerJobDetails"
                component={RoundedCustomerJobDetails}
                options={{
                    title: 'Job Details',
                    headerBackTitleVisible: false,
                }}
            />

            <Stack.Screen
                name="CustomerJobTickets"
                component={RoundedCustomerJobTickets}
                options={{title: 'Job Support Tickets'}}
            />
            <Stack.Screen
                name="CustomerCreateJobTicket"
                component={RoundedCustomerCreateJobTicket}
                options={{title: 'Report an Issue'}}
            />
            <Stack.Screen
                name="CustomerTicketDetails"
                component={RoundedSupportTicketConversation}
                options={{title: 'Support Conversation'}}
            />
            <Stack.Screen
                name="JobComment"
                component={RoundedJobComment}
                options={{
                    title: 'Rate Your Service',
                    headerBackTitleVisible: false,
                }}
            />
            <Stack.Screen
                name="CustomerJobMediaReview"
                component={RoundedCustomerJobMediaReview}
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