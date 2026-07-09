import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSelector } from 'react-redux';

import AuthStack from './AuthStack';
import MainAppDrawer from './MainAppDrawer';
import AuthSplash from '../components/loaders/AuthSplash';

import {
    selectToken,
    selectAuthLoading,
} from '../store/reducers/authSlice';

const Stack = createNativeStackNavigator();

export default function MainAppStack() {
    const token = useSelector(selectToken);
    const isLoading = useSelector(selectAuthLoading);

    if (isLoading) {
        return <AuthSplash />;
    }

    return (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
            {token ? (
                <Stack.Screen
                    name="MainAppDrawer"
                    component={MainAppDrawer}
                />
            ) : (
                <Stack.Screen
                    name="AuthStack"
                    component={AuthStack}
                />
            )}
        </Stack.Navigator>
    );
}