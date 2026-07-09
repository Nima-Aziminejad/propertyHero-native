import React, { useState, memo, useEffect } from 'react';
import { View, ActivityIndicator,LogBox } from 'react-native';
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
  const [navReady, setNavReady] = useState(false);

  useEffect(() => {
    dispatch(loadStoredAuth());
  }, [dispatch]);

  return (
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <NavigationContainer onReady={() => setNavReady(true)}>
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