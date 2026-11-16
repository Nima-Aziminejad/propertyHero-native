import {request} from './client';

export const notificationApi = {
    registerPushToken: async ({expoPushToken, deviceId = null, deviceName = null, platform = null, appVersion = null,}) => {
        return await request(
            '/notifications/push-token',
            {
                method: 'POST',
                body: JSON.stringify({
                    expo_push_token: expoPushToken,
                    device_id: deviceId,
                    device_name: deviceName,
                    platform,
                    app_version: appVersion,
                }),
            }
        );
    },

    deactivatePushToken: async (expoPushToken) => {
        return await request(
            '/notifications/push-token',
            {
                method: 'DELETE',
                body: JSON.stringify({
                    expo_push_token:
                    expoPushToken,
                }),
            }
        );
    },
};