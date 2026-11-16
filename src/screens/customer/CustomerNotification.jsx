import React, {useCallback, useEffect, useState,} from 'react';
import {View, StyleSheet, ActivityIndicator,} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {sharedPaddingHorizontal, sharedPaddingTop,} from '../../styles/sharedStyles';
import NotificationPreferenceList from '../../components/notification/NotificationPreferenceList';
import {showMessage} from 'react-native-flash-message';
import {customerApi} from "../../api";

const CustomerNotification = () => {
    const [groups, setGroups] = useState([]);
    const [loading, setLoading] = useState(false);
    const [updatingChannels, setUpdatingChannels] = useState({});

    const loadGroups = useCallback(async () => {
        setLoading(true);
        try {
            const result = await customerApi.notifications();
            setGroups(
                Array.isArray(result?.groups) ? result.groups : []
            );
        } catch (error) {
            showMessage({
                message: "Couldn't load notification preferences.",
                description: error?.message || 'An unexpected error occurred.',
                type: 'danger',
            });
            setGroups([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            loadGroups();
        }, [loadGroups])
    );

    const updateChannelInState = useCallback((preferenceId, channelId, enabled) => {
            setGroups((currentGroups) =>
                currentGroups.map((group) => {
                    if (String(group.id) !== String(preferenceId)) {
                        return group;
                    }
                    return {
                        ...group,
                        channels: group.channels.map(
                            (channel) => {
                                if (channel.id !== channelId) {
                                    return channel;
                                }
                                return {
                                    ...channel,
                                    enabled,
                                };
                            }
                        ),
                    };
                })
            );
        },
        []
    );

    const updatePreference = useCallback(async (preferenceId, channelId, enabled) => {
            const updateKey = `${preferenceId}:${channelId}`;
            if (updatingChannels[updateKey]) {
                return;
            }
            setUpdatingChannels((current) => ({...current, [updateKey]: true,}));

            try {
                const result = await customerApi.updateNotificationChannel({preferenceId, channelId, enabled,});
                updateChannelInState(preferenceId,channelId, Boolean(result?.enabled));
            } catch (error) {
                updateChannelInState(preferenceId, channelId, !enabled);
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
        [
            updateChannelInState,
            updatingChannels,
        ]
    );

    const handleChannelToggle = useCallback((preferenceId, channelId, nextEnabled) => {
            const updateKey = `${preferenceId}:${channelId}`;
            if (updatingChannels[updateKey]) {
                return;
            }
            updateChannelInState(preferenceId, channelId, nextEnabled);
            updatePreference(preferenceId, channelId, nextEnabled);
        }, [updateChannelInState, updatePreference, updatingChannels,]
    );

    return (
        <View style={styles.container}>
            {loading ? (
                <View style={styles.loader}>
                    <ActivityIndicator />
                </View>
            ) : (
                <NotificationPreferenceList
                    groups={groups}
                    defaultOpenId={groups[0]?.id ?? null}
                    onChannelToggle={handleChannelToggle}
                    updatingChannels={updatingChannels}
                />
            )}
        </View>
    );
};

export default CustomerNotification;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal:
        sharedPaddingHorizontal,
        paddingTop: sharedPaddingTop,
    },
    loader: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
});