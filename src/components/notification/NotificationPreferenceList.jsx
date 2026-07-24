import { useRef, useState } from "react";
import {View, Text, TouchableOpacity, Animated, LayoutAnimation, Platform, UIManager, StyleSheet,} from "react-native";
import {Ionicons, MaterialIcons, MaterialCommunityIcons, Feather,} from "@expo/vector-icons";
import {s} from "react-native-size-matters";
import {AppColors} from "../../styles/colors";

// Android needs this opt-in for LayoutAnimation pre-new-architecture.
if (
    Platform.OS === "android" &&
    UIManager.setLayoutAnimationEnabledExperimentalAndroid
) {
    UIManager.setLayoutAnimationEnabledExperimentalAndroid(true);
}

function ChannelToggle({ enabled, locked, onChange }) {
    const anim = useRef(new Animated.Value(enabled ? 1 : 0)).current;

    const handlePress = () => {
        const next = !enabled;
        Animated.timing(anim, {
            toValue: next ? 1 : 0,
            duration: 150,
            useNativeDriver: false,
        }).start();
        onChange(next);
    };

    if (locked) {
        return (
            <View accessibilityLabel="Disabled by administrator">
                <Ionicons name="lock-closed-outline" size={14} color="#9ca3af" />
            </View>
        );
    }

    const trackColor = anim.interpolate({
        inputRange: [0, 1],
        outputRange: ["#d9dce3", "#3b6fe0"],
    });
    const knobLeft = anim.interpolate({
        inputRange: [0, 1],
        outputRange: [2, 18],
    });

    return (
        <TouchableOpacity
            activeOpacity={0.8}
            onPress={handlePress}
            accessibilityRole="switch"
            accessibilityState={{ checked: enabled }}
        >
            <Animated.View style={[styles.switchTrack, { backgroundColor: trackColor }]}>
                <Animated.View style={[styles.switchKnob, { left: knobLeft }]} />
            </Animated.View>
        </TouchableOpacity>
    );
}

function ChannelRow({ channel, onChange }) {
    const subtitle =
        channel.description ?? (channel.locked ? "Disabled by administrator" : "Available");

    return (
        <View style={[styles.channelRow, channel.locked && { opacity: 0.55 }]}>

            {
                channel.icon === 'Email' && (
                    <Ionicons
                        name="mail-outline"
                        size={s(16)}
                        color={AppColors.second}
                    />
                )
            }
            {
                channel.icon === 'SMS' && (
                    <Ionicons
                        name="chatbubble-outline"
                        size={s(16)}
                        color={AppColors.second}
                    />
                )
            }
            {
                channel.icon === 'Mobile' && (
                    <Ionicons
                        name="phone-portrait-outline"
                        size={s(16)}
                        color={AppColors.second}
                    />
                )
            }

            <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.channelLabel}>{channel.label}</Text>
                <Text style={styles.channelSubtitle}>{subtitle}</Text>
            </View>
            <ChannelToggle
                enabled={!!channel.enabled}
                locked={!!channel.locked}
                onChange={onChange}
            />
        </View>
    );
}

function NotificationGroup({ group, isOpen, onToggleOpen, onChannelToggle }) {
    const collapsible = group.collapsible !== false; // default true
    const bodyVisible = collapsible ? isOpen : true;

    const available = group.channels.filter((c) => !c.locked).length;
    const enabledCount = group.channels.filter((c) => c.enabled && !c.locked).length;

    const HeaderWrapper = collapsible ? TouchableOpacity : View;
    const headerProps = collapsible
        ? { activeOpacity: 0.7, onPress: onToggleOpen, accessibilityRole: "button" }
        : {};

    return (
        <View style={styles.card}>
            <HeaderWrapper style={styles.header} {...headerProps}>
                <View style={styles.headerLeft}>
                    <Text style={styles.headerTitle}>{group.title}</Text>
                </View>
                <View style={styles.headerRight}>
                    <Text style={styles.badge}>
                        {enabledCount}/{available}
                    </Text>
                    {collapsible && (
                        <Ionicons
                            name={isOpen ? "chevron-up" : "chevron-down"}
                            size={16}
                            color={AppColors.second}
                        />
                    )}
                </View>
            </HeaderWrapper>

            {bodyVisible && (
                <View style={styles.body}>
                    {group.channels.map((channel, i) => (
                        <View key={channel.id}>
                            {i > 0 && <View style={styles.divider} />}
                            <ChannelRow
                                channel={channel}
                                onChange={(nextEnabled) =>
                                    onChannelToggle(group.id, channel.id, nextEnabled)
                                }
                            />
                        </View>
                    ))}
                </View>
            )}
        </View>
    );
}

export default function NotificationPreferenceList({groups, defaultOpenId = null, onChannelToggle,}) {
    const [openId, setOpenId] = useState(defaultOpenId);
    const toggleOpen = (groupId) => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setOpenId((current) => (current === groupId ? null : groupId));
    };

    return (
        <View style={styles.list}>
            {groups.map((group) => (
                <NotificationGroup
                    key={group.id}
                    group={group}
                    isOpen={openId === group.id}
                    onToggleOpen={() => toggleOpen(group.id)}
                    onChannelToggle={onChannelToggle}
                />
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    list: {
        gap: 8,
        width: "100%",
    },
    card: {
        backgroundColor: AppColors.white,
        borderWidth: s(1),
        borderColor: AppColors.second,
        borderRadius: s(12),
        overflow: "hidden",
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: s(10),
        paddingHorizontal: s(13),
    },
    headerLeft: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        flexShrink: 1,
    },
    headerTitle: {
        fontSize: s(13),
        fontWeight: "600",
        color: AppColors.second,
    },
    headerRight: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    badge: {
        fontSize: s(10),
        fontWeight: "500",
        color: AppColors.second,
    },
    body: {
        paddingHorizontal: s(11),
        paddingBottom: s(10),
        borderTopWidth: s(1),
        borderTopColor: AppColors.second,
    },
    divider: {
        borderTopWidth: s(1),
        borderTopColor: AppColors.medGray,
    },
    channelRow: {
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: s(8),
    },
    channelLabel: {
        fontSize: s(12),
        color: AppColors.second,
    },
    channelSubtitle: {
        fontSize: s(10),
        color: AppColors.medGray,
        marginTop: 1,
    },
    switchTrack: {
        width: s(32),
        height: s(17),
        borderRadius: 999,
        justifyContent: "center",
    },
    switchKnob: {
        position: "absolute",
        top: s(1),
        width: s(15),
        height: s(15),
        borderRadius: s(8),
        backgroundColor: "#fff",
    },
});