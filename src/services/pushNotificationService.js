import {Platform,} from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import {notificationApi,} from '../api';
import {secureStorage,} from '../utils/secureStorage';
import {EXPO_PUSH_TOKEN_KEY,} from '../constants/storage-keys';

Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
    }),
});

const configureAndroidChannel =
    async () => {
        if (Platform.OS !== 'android') {
            return;
        }

        await Notifications
            .setNotificationChannelAsync(
                'default',
                {
                    name: 'Property Hero notifications',
                    description: 'Property Hero notifications.',
                    importance: Notifications.AndroidImportance.MAX,
                    vibrationPattern: [0, 250, 250, 250],
                    lightColor: '#F6490D',
                    lockscreenVisibility:
                    Notifications.AndroidNotificationVisibility.PUBLIC,
                }
            );
    };

const getExpoProjectId = () => {
    return (
        Constants.expoConfig?.extra?.eas?.projectId ||
        Constants.easConfig?.projectId || null
    );
};

const requestNotificationPermission =
    async () => {
        const current =
            await Notifications.getPermissionsAsync();

        if (current.status === 'granted') {
            return true;
        }
        const requested = await Notifications.requestPermissionsAsync();
        return (requested.status === 'granted');
    };

const getDeviceName = () => {
    return (Device.deviceName || Device.modelName || 'Unknown device');
};

export const registerPushNotifications =
    async () => {
        if (!Device.isDevice) {
            console.warn('Push notifications require a physical device.');
            return null;
        }

        await configureAndroidChannel();

        const permissionGranted =
            await requestNotificationPermission();

        if (!permissionGranted) {
            console.warn('Notification permission was not granted.');
            return null;
        }

        const projectId = getExpoProjectId();

        if (!projectId) {
            throw new Error(
                'Expo projectId is missing. Run eas init and rebuild the development app.'
            );
        }

        const tokenResponse =
            await Notifications.getExpoPushTokenAsync({
                projectId,
            });

        const expoPushToken = tokenResponse.data;

        if (!expoPushToken) {
            throw new Error('Expo did not return a push token.');
        }

        const storedExpoPushToken =
            await secureStorage.getItem(EXPO_PUSH_TOKEN_KEY);

        if (storedExpoPushToken === expoPushToken) {
            return expoPushToken;
        }

        await notificationApi.registerPushToken({
            expoPushToken,
            deviceId: Constants.sessionId || null,
            deviceName: getDeviceName(),
            platform: Platform.OS,
            appVersion:
                Constants.expoConfig?.version || null,
        });

        await secureStorage.setItem(
            EXPO_PUSH_TOKEN_KEY,
            expoPushToken
        );

        return expoPushToken;
    };

export const deactivatePushNotifications =
    async () => {
        const expoPushToken =
            await secureStorage.getItem(EXPO_PUSH_TOKEN_KEY);

        if (!expoPushToken) {
            return;
        }

        try {
            await notificationApi.deactivatePushToken(
                expoPushToken
            );
        } finally {
            await secureStorage.removeItem(
                EXPO_PUSH_TOKEN_KEY
            );
        }
    };