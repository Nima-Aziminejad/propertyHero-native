import React, {useCallback, useState} from 'react';
import {
    View,
    StyleSheet,
    ActivityIndicator,
    ScrollView,
    RefreshControl,
} from 'react-native';

import {useActiveScreenEffect} from '../../hooks/useActiveScreenEffect';

import {
    sharedPaddingHorizontal,
    sharedPaddingTop,
    sharedPaddingBottom,
} from '../../styles/sharedStyles';

import {AppColors} from '../../styles/colors';
import NotificationPreferenceList from '../../components/notification/NotificationPreferenceList';
import {showMessage} from 'react-native-flash-message';
import {customerApi} from '../../api';

const CustomerNotification = () => {
    const [groups, setGroups] = useState([]);
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [updatingChannels, setUpdatingChannels] = useState({});

    const loadGroups = useCallback(async (signal, isRefreshing = false) => {
        if (isRefreshing) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        try {
            const result = await customerApi.notifications({signal});

            if (signal?.aborted) return;

            setGroups(
                Array.isArray(result?.groups) ? result.groups : []
            );

        } catch (error) {
            if (signal?.aborted) return;

            showMessage({
                message: "Couldn't load notification preferences.",
                description: error?.message || 'An unexpected error occurred.',
                type: 'danger',
            });

        } finally {
            if (!signal?.aborted) {
                setLoading(false);
                setRefreshing(false);
            }
        }
    }, []);

    useActiveScreenEffect(
        useCallback(() => {
            const controller = new AbortController();

            void loadGroups(controller.signal);

            return () => controller.abort();
        }, [loadGroups])
    );

    const onRefresh = useCallback(async () => {
        await loadGroups(undefined, true);
    }, [loadGroups]);

    const updateChannelInState = useCallback(
        (preferenceId, channelId, enabled) => {
            setGroups((currentGroups) =>
                currentGroups.map((group) => {
                    if (String(group.id) !== String(preferenceId)) {
                        return group;
                    }

                    return {
                        ...group,
                        channels: group.channels.map((channel) => {
                            if (String(channel.id) !== String(channelId)) {
                                return channel;
                            }

                            return {
                                ...channel,
                                enabled,
                            };
                        }),
                    };
                })
            );
        },
        []
    );

    const updatePreference = useCallback(
        async (preferenceId, channelId, enabled) => {
            const updateKey = `${preferenceId}:${channelId}`;

            if (updatingChannels[updateKey]) {
                return;
            }

            setUpdatingChannels((current) => ({
                ...current,
                [updateKey]: true,
            }));

            try {
                const result = await customerApi.updateNotificationChannel({
                    preferenceId,
                    channelId,
                    enabled,
                });

                updateChannelInState(
                    preferenceId,
                    channelId,
                    Boolean(result?.enabled)
                );

            } catch (error) {
                updateChannelInState(
                    preferenceId,
                    channelId,
                    !enabled
                );

                showMessage({
                    message: "Couldn't update notification preference.",
                    description: error?.message || 'An unexpected error occurred.',
                    type: 'danger',
                });

            } finally {
                setUpdatingChannels((current) => {
                    const next = {...current};

                    delete next[updateKey];

                    return next;
                });
            }
        },
        [updateChannelInState, updatingChannels]
    );

    const handleChannelToggle = useCallback(
        (preferenceId, channelId, nextEnabled) => {
            const updateKey = `${preferenceId}:${channelId}`;

            if (updatingChannels[updateKey]) {
                return;
            }

            updateChannelInState(
                preferenceId,
                channelId,
                nextEnabled
            );

            void updatePreference(
                preferenceId,
                channelId,
                nextEnabled
            );
        },
        [
            updateChannelInState,
            updatePreference,
            updatingChannels,
        ]
    );

    return (
        <View style={styles.container}>
            {loading ? (
                <View style={styles.loader}>
                    <ActivityIndicator color={AppColors.primary}/>
                </View>
            ) : (
                <ScrollView
                    style={styles.scroll}
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={onRefresh}
                            tintColor={AppColors.primary}
                            colors={[AppColors.primary]}
                        />
                    }
                >
                    <NotificationPreferenceList
                        groups={groups}
                        defaultOpenId={groups[0]?.id ?? null}
                        onChannelToggle={handleChannelToggle}
                        updatingChannels={updatingChannels}
                    />
                </ScrollView>
            )}
        </View>
    );
};

export default CustomerNotification;

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },

    scroll: {
        flex: 1,
    },

    scrollContent: {
        flexGrow: 1,
        paddingHorizontal: sharedPaddingHorizontal,
        paddingTop: sharedPaddingTop,
        paddingBottom: sharedPaddingBottom,
    },

    loader: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
});