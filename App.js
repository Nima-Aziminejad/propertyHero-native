import React, { useState, memo, useEffect,useCallback, useRef, } from 'react';
import { View, ActivityIndicator,LogBox } from 'react-native';
import {useSelector,} from 'react-redux';
import {selectToken,} from './src/store/reducers/authSlice';
import {usePushNotifications,} from './src/hooks/usePushNotifications';
import { SafeAreaProvider, initialWindowMetrics, useSafeAreaInsets } from 'react-native-safe-area-context';
import FlashMessage from 'react-native-flash-message';
import { useFonts } from 'expo-font';
import { Provider, useDispatch } from 'react-redux';
import { NavigationContainer } from '@react-navigation/native';
import { store } from './src/store/store';
import { loadStoredAuth } from './src/hooks/authBootstrap';
import MainAppStack from "./src/navigation/MainAppStack";


LogBox.ignoreLogs([
    'InteractionManager has been deprecated',
]);

const FlashHost = memo(function FlashHost() {
  const insets = useSafeAreaInsets();

  return (
      <FlashMessage
          position="top"
          statusBarHeight={insets.top || 0}
      />
  );
});

function AppContent() {
    const dispatch = useDispatch();
    const token = useSelector(selectToken);
    const navigationRef = useRef(null);
    const [navReady, setNavReady,] = useState(false);
    const navReadyRef = useRef(false);

    useEffect(() => {
        dispatch(loadStoredAuth());
    }, [dispatch]);

    const handleNotificationReceived =
        useCallback((notification) => {
            const content = notification?.request?.content;
            console.log('Notification received:', content);
        }, []);

    const handleNotificationPressed =
        useCallback((response) => {
            const data = response?.notification?.request?.content?.data || {};
            console.log('Notification pressed:', data);
            if (data.screen && navReadyRef.current) {
                navigationRef.current?.navigate(data.screen, data.params || {});
            }
        }, []);

    usePushNotifications({
        enabled: Boolean(token),
        onNotificationReceived:
        handleNotificationReceived,
        onNotificationPressed:
        handleNotificationPressed,
    });

    return (
        <SafeAreaProvider
            initialMetrics={
                initialWindowMetrics
            }
        >
            <NavigationContainer
                ref={navigationRef}
                onReady={() => {
                    navReadyRef.current = true;
                    setNavReady(true);
                }}
            >
                <MainAppStack />
            </NavigationContainer>

            {navReady && <FlashHost />}
        </SafeAreaProvider>
    );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    'Nunito-Bold': require('./src/assets/fonts/Nunito-Bold.ttf'),
    'Nunito-Medium': require('./src/assets/fonts/Nunito-Medium.ttf'),
  });

  if (!fontsLoaded) {
    return (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" />
        </View>
    );
  }

  return (
      <Provider store={store}>
        <AppContent />
      </Provider>
  );
}