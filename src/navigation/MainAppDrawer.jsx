import React from 'react';
import { View, StyleSheet } from 'react-native';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { useSelector } from 'react-redux';

import { selectAuthUser } from '../store/reducers/authSlice';
import { hasAnyRole, ROLE_GROUPS } from '../utils/roles';
import CustomDrawerContent from './CustomDrawerContent';

import AdminHome from '../screens/admin/AdminHome';
import AdminProfile from "../screens/admin/AdminProfile";

import ProviderStack from './ProviderStack';
import ProviderProfile from "../screens/provider/ProviderProfile";
import BillingOverview from "../screens/provider/BillingOverview";
import Notification from "../screens/provider/Notification";
import ProviderJobs from '../screens/provider/ProviderJobs';

import CustomerHome from '../screens/customer/CustomerHome';
import CustomerPayment from '../screens/customer/CustomerPayment';
import CustomerHistory from '../screens/customer/CustomerHistory';
import CustomerCalender from '../screens/customer/CustomerCalender';

import UnauthorizedScreen from '../screens/common/UnauthorizedScreen';
import { AppColors } from '../styles/colors';

const Drawer = createDrawerNavigator();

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

export default function MainAppDrawer() {
    const user = useSelector(selectAuthUser);

    const isAdmin = hasAnyRole(user, ROLE_GROUPS.admin);
    const isProvider = hasAnyRole(user, ROLE_GROUPS.provider);
    const isCustomer = hasAnyRole(user, ROLE_GROUPS.customer);

    const initialRouteName = isAdmin
        ? 'AdminHome'
        : isProvider
            ? 'ProviderHome'
            : isCustomer
                ? 'CustomerHome'
                : 'Unauthorized';

    const menuItems = isAdmin
        ? [
            { label: 'Dashboard', icon: 'grid', routeName: 'AdminHome' },
            { label: 'Profile', icon: 'user', routeName: 'AdminProfile' }
        ]
        : isProvider
            ? [
                { label: 'Dashboard', icon: 'grid', routeName: 'ProviderHome' },
                { label: 'Profile', icon: 'user', routeName: 'ProviderProfile' },
                { label: 'Billing Overview', icon: 'credit-card', routeName: 'ProviderBillingOverview' },
                { label: 'Notification', icon: 'bell', routeName: 'ProviderNotification' },
                { label: 'Jobs', icon: 'briefcase', routeName: 'ProviderJobs' },
            ]
            : isCustomer
                ? [
                    { label: 'Dashboard', icon: 'grid', routeName: 'CustomerHome' },
                    { label: 'Payment', icon: 'credit-card', routeName: 'CustomerPayment' },
                    { label: 'History', icon: 'clock', routeName: 'CustomerHistory' },
                    { label: 'Calendar', icon: 'calendar', routeName: 'CustomerCalender' },
                ]
                : [];

    return (
        <Drawer.Navigator
            initialRouteName={initialRouteName}
            drawerContent={(props) => (
                <CustomDrawerContent {...props} menuItems={menuItems} />
            )}
            screenOptions={{
                headerTitleAlign: 'center',
                headerTintColor: AppColors.second,
                headerStyle: {
                    backgroundColor: AppColors.lightGray,
                    elevation: 0,
                    shadowOpacity: 0,
                },
                sceneContainerStyle: {
                    backgroundColor: AppColors.lightGray,
                },
            }}
        >
            {isAdmin && (
                <>
                    <Drawer.Screen
                        name="AdminHome"
                        component={withRoundedScreen(AdminHome)}
                        options={{ title: 'Dashboard' }}
                    />

                    <Drawer.Screen
                        name="AdminProfile"
                        component={withRoundedScreen(AdminProfile)}
                        options={{ title: 'Profile' }}
                    />
                </>
            )}

            {isProvider && (
                <>
                    <Drawer.Screen
                        name="ProviderHome"
                        component={withRoundedScreen(ProviderStack)}
                        options={{
                            title: 'Dashboard',
                            headerShown: false,
                        }}
                    />
                    <Drawer.Screen
                        name="ProviderProfile"
                        component={withRoundedScreen(ProviderProfile)}
                        options={{ title: 'Profile' }}
                    />
                    <Drawer.Screen
                        name="ProviderBillingOverview"
                        component={withRoundedScreen(BillingOverview)}
                        options={{ title: 'Billing Overview' }}
                    />
                    <Drawer.Screen
                        name="ProviderNotification"
                        component={withRoundedScreen(Notification)}
                        options={{ title: 'Notification' }}
                    />
                    <Drawer.Screen
                        name="ProviderJobs"
                        component={withRoundedScreen(ProviderJobs)}
                        options={{ title: 'Jobs' }}
                    />
                </>
            )}

            {isCustomer && (
                <>
                    <Drawer.Screen
                        name="CustomerHome"
                        component={withRoundedScreen(CustomerHome)}
                        options={{ title: 'Dashboard' }}
                    />

                    <Drawer.Screen
                        name="CustomerPayment"
                        component={withRoundedScreen(CustomerPayment)}
                        options={{ title: 'Payment' }}
                    />

                    <Drawer.Screen
                        name="CustomerHistory"
                        component={withRoundedScreen(CustomerHistory)}
                        options={{ title: 'History' }}
                    />

                    <Drawer.Screen
                        name="CustomerCalender"
                        component={withRoundedScreen(CustomerCalender)}
                        options={{ title: 'Calendar' }}
                    />
                </>
            )}

            <Drawer.Screen
                name="Unauthorized"
                component={withRoundedScreen(UnauthorizedScreen)}
                options={{ title: 'Access' }}
            />
        </Drawer.Navigator>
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