import React from 'react';
import { TouchableOpacity } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

import ProviderHome from '../screens/provider/ProviderHome';
import BookingDetails from '../screens/provider/BookingDetails';
import { AppColors } from '../styles/colors';
import { s } from 'react-native-size-matters';

const Stack = createNativeStackNavigator();

const ProviderStack = ({ navigation }) => {
    return (
        <Stack.Navigator
            screenOptions={{
                headerTitleAlign: 'center',
                headerTintColor: AppColors.second,
                headerStyle: {
                    backgroundColor: AppColors.white,
                },
                contentStyle: {
                    backgroundColor: AppColors.white,
                },
            }}
        >
            <Stack.Screen
                name="ProviderDashboard"
                component={ProviderHome}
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
                component={BookingDetails}
                options={{
                    title: 'Booking Details',
                    headerBackTitleVisible: false,
                }}
            />
        </Stack.Navigator>
    );
};

export default ProviderStack;