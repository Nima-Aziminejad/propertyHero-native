import React from 'react'
import {Platform, View, StyleSheet, Text} from 'react-native'
import {createNativeStackNavigator} from "@react-navigation/native-stack";
import HeaderMenuButton from './HeaderMenuButton';
import MenuScreenHeader from './MenuScreenHeader';
import {AppColors} from "../styles/colors";
import CustomerProfile from "../screens/customer/CustomerProfile";
import BusinessDetails from "../screens/customer/Profile/BusinessDetails";
import AddressDetails from "../screens/customer/Profile/AddressDetails";
import EditCustomerProfile from "../screens/customer/Profile/EditCustomerProfile";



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

const RoundedCustomerProfile = withRoundedScreen(CustomerProfile);
const RoundedEditCustomerProfile = withRoundedScreen(EditCustomerProfile);
const RoundedBusinessDetails = withRoundedScreen(BusinessDetails);
const RoundedAddressDetails = withRoundedScreen(AddressDetails);


const CustomerStack =({ navigation })=>{
    return(
        <Stack.Navigator
            screenOptions={{
                headerTitleAlign: 'center',
                headerTintColor: AppColors.second,
                headerStyle: {backgroundColor: AppColors.lightGray,},
                // Keep native header actions unframed on iOS 26+ (matches Android).
                headerLeftBackgroundVisible: false,
                headerRightBackgroundVisible: false,
                headerShadowVisible: false,
                contentStyle: {backgroundColor: AppColors.lightGray,}
            }}
        >
            <Stack.Screen
                name="CustomerProfiles"
                component={RoundedCustomerProfile}
                options={{
                    title: 'Profile',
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
                name="EditCustomerProfile"
                component={RoundedEditCustomerProfile}
                options={{
                    title: 'Edit Profile',
                    headerBackTitleVisible: false,
                }}
            />
            <Stack.Screen
                name="BusinessDetails"
                component={RoundedBusinessDetails}
                options={{
                    title: 'Business Details',
                    headerBackTitleVisible: false,
                }}
            />
            <Stack.Screen
                name="AddressDetails"
                component={RoundedAddressDetails}
                options={{
                    title: 'Address Details',
                    headerBackTitleVisible: false,
                }}
            />
        </Stack.Navigator>
    )
};

export default CustomerStack;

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