import React from 'react';
import {Platform, StyleSheet, View} from 'react-native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';

import ProviderSupportTickets from '../screens/provider/ProviderSupportTickets';
import SupportTicketConversation from '../screens/customer/SupportTicketConversation';
import HeaderMenuButton from './HeaderMenuButton';
import MenuScreenHeader from './MenuScreenHeader';
import {AppColors} from '../styles/colors';

const Stack = createNativeStackNavigator();

function withRoundedScreen(Component) {
    return function RoundedScreen(props) {
        return (
            <View style={styles.screenWrapper}>
                <View style={styles.roundedContent}>
                    <Component {...props}/>
                </View>
            </View>
        );
    };
}

function ProviderTicketConversation(props) {
    return <SupportTicketConversation {...props} mode="provider"/>;
}

const TicketListScreen = withRoundedScreen(ProviderSupportTickets);
const TicketDetailsScreen = withRoundedScreen(ProviderTicketConversation);

export default function ProviderSupportStack({navigation}) {
    return (
        <Stack.Navigator
            screenOptions={{
                headerTitleAlign: 'center',
                headerTintColor: AppColors.second,
                headerStyle: {backgroundColor: AppColors.lightGray},
                // Keep native header actions unframed on iOS 26+ (matches Android).
                headerLeftBackgroundVisible: false,
                headerRightBackgroundVisible: false,
                headerShadowVisible: false,
                contentStyle: {backgroundColor: AppColors.lightGray},
            }}
        >
            <Stack.Screen
                name="ProviderSupportTickets"
                component={TicketListScreen}
                options={{
                    title: 'Support Tickets',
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
                name="ProviderTicketDetails"
                component={TicketDetailsScreen}
                options={{title: 'Support Conversation', headerBackTitleVisible: false}}
            />
        </Stack.Navigator>
    );
}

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