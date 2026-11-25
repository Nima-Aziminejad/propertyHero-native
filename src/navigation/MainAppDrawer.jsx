import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { useSelector } from 'react-redux';

import { selectAuthUser } from '../store/reducers/authSlice';
import { hasAnyRole, ROLE_GROUPS } from '../utils/roles';
import CustomDrawerContent from './CustomDrawerContent';
import HeaderMenuButton from './HeaderMenuButton';
import MenuScreenHeader from './MenuScreenHeader';

import AdminHome from '../screens/admin/AdminHome';
import AdminProfile from "../screens/admin/AdminProfile";

import ProviderStack from './ProviderStack';
import ProviderSupportStack from './ProviderSupportStack';
import ProviderProfile from "../screens/provider/ProviderProfile";
import BillingOverview from "../screens/provider/BillingOverview";
import Notification from "../screens/provider/Notification";
import Review from "../screens/provider/Review";

import CustomerCalendarStack from './CustomerCalendarStack';
import CustomerQuoteStack from './CustomerQuoteStack';
import CustomerStack from "./CustomerStack";
import CustomerLinkEmail from "../screens/customer/CustomerLinkEmail";
import CustomerNotification from "../screens/customer/CustomerNotification";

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

const RoundedAdminHome = withRoundedScreen(AdminHome);
const RoundedAdminProfile = withRoundedScreen(AdminProfile);
const RoundedProviderStack = withRoundedScreen(ProviderStack);
const RoundedProviderSupportStack = withRoundedScreen(ProviderSupportStack);
const RoundedProviderProfile = withRoundedScreen(ProviderProfile);
const RoundedReview = withRoundedScreen(Review);
const RoundedBillingOverview = withRoundedScreen(BillingOverview);
const RoundedNotification = withRoundedScreen(Notification);
const RoundedCustomerStack = withRoundedScreen(CustomerStack);
const RoundedCustomerNotification = withRoundedScreen(CustomerNotification);
const RoundedUnauthorizedScreen = withRoundedScreen(UnauthorizedScreen);


const RoundedLinkEmail = withRoundedScreen(CustomerLinkEmail);

export default function MainAppDrawer() {
    const user = useSelector(selectAuthUser);

    const isAdmin = hasAnyRole(user, ROLE_GROUPS.admin);
    const isProvider = hasAnyRole(user, ROLE_GROUPS.provider);
    const isCustomer = hasAnyRole(user, ROLE_GROUPS.customer);

    const canLinkEmail = Platform.OS === 'ios' && isCustomer && !isAdmin && !isProvider && user?.can_link_apple_email === true;

    const initialRouteName = isAdmin
        ? 'AdminHome'
        : isProvider
            ? 'ProviderHome'
            : isCustomer
                ? 'CustomerHome'
                : 'Unauthorized';

    const menuItems = isAdmin
        ? [
            { label: 'Home', icon: 'home', routeName: 'AdminHome' },
            { label: 'Profile', icon: 'user', routeName: 'AdminProfile' }
        ]
        : isProvider
            ? [
                { label: 'Dashboard', icon: 'grid', routeName: 'ProviderHome' },
                { label: 'Support Tickets', icon: 'message-circle', routeName: 'ProviderSupport' },
                { label: 'Profile', icon: 'user', routeName: 'ProviderProfile' },
                { label: 'Review', icon: 'star', routeName: 'ProviderReview' },
                { label: 'Billing Overview', icon: 'credit-card', routeName: 'ProviderBillingOverview' },
                { label: 'Notification', icon: 'bell', routeName: 'ProviderNotification' }
            ]
            : isCustomer
                ? [
                    { label: 'Dashboard', icon: 'grid', routeName: 'CustomerHome' },
                    { label: 'Quotes', icon: 'file-text', routeName: 'CustomerQuotes' },
                    { label: 'Profile', icon: 'user', routeName: 'CustomerProfile' },
                    { label: 'Notification', icon: 'bell', routeName: 'CustomerNotification' },
                    ...(canLinkEmail ? [{ label: 'Link Email', icon: 'mail', routeName: 'CustomerLinkEmail' }] : []),
                ]
                : [];

    return (
        <Drawer.Navigator
            initialRouteName={initialRouteName}
            drawerContent={(props) => (
                <CustomDrawerContent {...props} menuItems={menuItems} />
            )}
            screenOptions={({navigation}) => ({
                header: ({options, route}) => (
                    <MenuScreenHeader options={options} route={route} />
                ),
                headerTitleAlign: 'center',
                headerTintColor: AppColors.second,
                headerLeft: () => (
                    <HeaderMenuButton onPress={() => navigation.openDrawer()} />
                ),
                headerStyle: {
                    backgroundColor: AppColors.lightGray,
                    elevation: 0,
                    shadowOpacity: 0,
                },
                sceneContainerStyle: {
                    backgroundColor: AppColors.lightGray,
                },
            })}
        >
            {isAdmin && (
                <>
                    <Drawer.Screen
                        name="AdminHome"
                        component={RoundedAdminHome}
                        options={{title: 'Home'}}
                    />

                    <Drawer.Screen
                        name="AdminProfile"
                        component={RoundedAdminProfile}
                        options={{title: 'Profile'}}
                    />
                </>
            )}

            {isProvider && (
                <>
                    <Drawer.Screen
                        name="ProviderHome"
                        component={RoundedProviderStack}
                        options={{
                            title: 'Dashboard',
                            headerShown: false,
                        }}
                    />
                    <Drawer.Screen
                        name="ProviderSupport"
                        component={RoundedProviderSupportStack}
                        options={{title: 'Support Tickets', headerShown: false}}
                    />
                    <Drawer.Screen
                        name="ProviderProfile"
                        component={RoundedProviderProfile}
                        options={{ title: 'Profile' }}
                    />
                    <Drawer.Screen
                        name="ProviderReview"
                        component={RoundedReview}
                        options={{ title: 'Review' }}
                    />
                    <Drawer.Screen
                        name="ProviderBillingOverview"
                        component={RoundedBillingOverview}
                        options={{ title: 'Billing Overview' }}
                    />
                    <Drawer.Screen
                        name="ProviderNotification"
                        component={RoundedNotification}
                        options={{ title: 'Notification' }}
                    />
                </>
            )}

            {isCustomer && (
                <>
                    <Drawer.Screen
                        name="CustomerHome"
                        component={CustomerCalendarStack}
                        options={{
                            title: 'Dashboard',
                            headerShown: false,
                        }}
                    />
                    <Drawer.Screen
                        name="CustomerQuotes"
                        component={CustomerQuoteStack}
                        options={{
                            title: 'Quotes',
                            headerShown: false,
                        }}
                    />
                    <Drawer.Screen
                        name="CustomerProfile"
                        component={RoundedCustomerStack}
                        options={{
                            title: 'Profile',
                            headerShown: false,
                        }}
                    />
                    <Drawer.Screen
                        name="CustomerNotification"
                        component={RoundedCustomerNotification}
                        options={{ title: 'Notification' }}
                    />
                    {canLinkEmail && <Drawer.Screen name="CustomerLinkEmail" component={RoundedLinkEmail} options={{ title: 'Link Email' }} />}
                </>
            )}

            <Drawer.Screen
                name="Unauthorized"
                component={RoundedUnauthorizedScreen}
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