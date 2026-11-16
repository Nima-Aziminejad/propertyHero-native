import {
    useEffect,
    useRef,
} from 'react';

import * as Notifications
    from 'expo-notifications';

import {
    registerPushNotifications,
} from '../services/pushNotificationService';

export const usePushNotifications = ({enabled, onNotificationReceived, onNotificationPressed,}) => {
    const receivedListenerRef = useRef(null);
    const responseListenerRef = useRef(null);

    useEffect(() => {
        if (!enabled) {return undefined;}

        registerPushNotifications()
            .then((token) => {
                if (token) {
                    console.log(
                        'Expo push token ready:',
                        token
                    );
                }
            })
            .catch((error) => {
                console.error('Unable to register push notifications:', error);
            });

        receivedListenerRef.current =
            Notifications
                .addNotificationReceivedListener(
                    (notification) => {
                        onNotificationReceived?.(
                            notification
                        );
                    }
                );

        responseListenerRef.current =
            Notifications
                .addNotificationResponseReceivedListener(
                    (response) => {
                        onNotificationPressed?.(
                            response
                        );
                    }
                );

        return () => {
            receivedListenerRef
                .current
                ?.remove();

            responseListenerRef
                .current
                ?.remove();
        };
    }, [
        enabled,
        onNotificationReceived,
        onNotificationPressed,
    ]);
};