import React from 'react';
import {
    Platform,
    StyleSheet,
    View,
} from 'react-native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';

import CustomerQuoteList from '../screens/customer/quotes/CustomerQuoteList';
import CustomerQuoteCreate from '../screens/customer/quotes/CustomerQuoteCreate';
import CustomerQuoteDetails from '../screens/customer/quotes/CustomerQuoteDetails';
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

const RoundedCustomerQuoteList = withRoundedScreen(CustomerQuoteList);
const RoundedCustomerQuoteCreate = withRoundedScreen(CustomerQuoteCreate);
const RoundedCustomerQuoteDetails = withRoundedScreen(CustomerQuoteDetails);


const CustomerQuoteStack = ({navigation}) => (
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
            name="CustomerQuoteList"
            component={RoundedCustomerQuoteList}
            options={{
                title: 'Quotes',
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
            name="CustomerQuoteCreate"
            component={RoundedCustomerQuoteCreate}
            options={{
                title: 'Request a Quote',
                headerBackTitleVisible: false,
            }}
        />

        <Stack.Screen
            name="CustomerQuoteDetails"
            component={RoundedCustomerQuoteDetails}
            options={{
                title: 'Quote Details',
                headerBackTitleVisible: false,
            }}
        />
    </Stack.Navigator>
);

export default CustomerQuoteStack;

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