import React, { useState } from 'react';
import {
    View,
    StyleSheet,
    Image,
    TouchableOpacity,
} from 'react-native';
import {deactivatePushNotifications,} from '../services/pushNotificationService';
import { DrawerContentScrollView } from '@react-navigation/drawer';
import { useDispatch, useSelector } from 'react-redux';
import { Feather } from '@expo/vector-icons';
import { s } from 'react-native-size-matters';

import AppSafeView from '../components/views/AppSafeView';
import AppText from '../components/texts/AppText';
import AccountDeletionModal from '../components/modals/AccountDeletionModal';
import Constants from 'expo-constants';

import {
    selectAuthUser,
    logout,
} from '../store/reducers/authSlice';

import {authApi} from "../api";
import { AppColors } from '../styles/colors';
import { IMAGES } from '../constants/image-paths';
import { sharedPaddingHorizontal } from '../styles/sharedStyles';
import {openPrivacyPolicy,} from '../services/publicWebsiteLinks';

function DrawerMenuItem({
                            label,
                            icon,
                            routeName,
                            navigation,
                            activeRouteName,
                        }) {
    const isActive = activeRouteName === routeName;

    const color = isActive
        ? AppColors.primary
        : AppColors.second;

    const handlePress = () => {
        navigation.navigate(routeName);
    };

    return (
        <TouchableOpacity
            style={[
                styles.menuItem,
                isActive && styles.activeMenuItem,
            ]}
            onPress={handlePress}
            activeOpacity={0.7}
        >
            <Feather
                name={icon}
                size={s(22)}
                color={color}
            />

            <AppText
                variant={isActive ? 'bold' : 'medium'}
                style={[
                    styles.menuText,
                    { color },
                ]}
            >
                {label}
            </AppText>
        </TouchableOpacity>
    );
}

export default function CustomDrawerContent(props) {
    const {
        navigation,
        state,
        menuItems = [],
    } = props;

    const dispatch = useDispatch();
    const user = useSelector(selectAuthUser);

    const [isLoggingOut, setIsLoggingOut] =
        useState(false);

    const [deleteVisible, setDeleteVisible] = useState(false);

    const activeRouteName =
        state?.routeNames?.[state?.index];

    const fullName = [
        user?.name,
        user?.family,
    ]
        .filter(Boolean)
        .join(' ');

    const avatarSource = user?.photo
        ? {
            uri: user.photo,
        }
        : IMAGES.user;

    const handleLogout = async () => {
        if (isLoggingOut) {
            return;
        }

        setIsLoggingOut(true);

        try {
            await deactivatePushNotifications();
            await authApi.logout();
        } catch (error) {
            /*
             * The local session must still be removed when:
             * - the token has expired
             * - the server is unavailable
             * - Laravel returns 401
             */
            console.error(
                'Server logout failed:',
                error?.message || error
            );
        } finally {
            dispatch(logout());
            setIsLoggingOut(false);
        }
    };

    return (
        <AppSafeView style={styles.safeView}>
            <DrawerContentScrollView
                {...props}
                contentContainerStyle={styles.container}
                showsVerticalScrollIndicator={false}
            >
                <View>
                    <View style={styles.profileBox}>
                        <Image
                            source={avatarSource}
                            style={styles.avatar}
                            resizeMode="cover"
                        />

                        <AppText
                            variant="bold"
                            style={styles.name}
                        >
                            {fullName || 'User'}
                        </AppText>
                    </View>

                    <View style={styles.line} />

                    {menuItems.map((item) => (
                        <DrawerMenuItem
                            key={item.routeName}
                            label={item.label}
                            icon={item.icon}
                            routeName={item.routeName}
                            navigation={navigation}
                            activeRouteName={activeRouteName}
                        />
                    ))}

                    <TouchableOpacity
                        style={[
                            styles.menuItem,
                            isLoggingOut &&
                            styles.disabledButton,
                        ]}
                        onPress={handleLogout}
                        activeOpacity={0.7}
                        disabled={isLoggingOut}
                    >
                        <Feather
                            name="log-out"
                            size={s(20)}
                            color={AppColors.second}
                        />

                        <AppText
                            variant="medium"
                            style={[
                                styles.menuText,
                                {
                                    color: AppColors.second,
                                },
                            ]}
                        >
                            {isLoggingOut
                                ? 'Logging out...'
                                : 'Logout'}
                        </AppText>
                    </TouchableOpacity>
                </View>

                <View style={styles.footer}>
                    <View style={styles.line} />
                    <TouchableOpacity
                        style={styles.menuItem}
                        accessibilityRole="link"
                        onPress={openPrivacyPolicy}
                        activeOpacity={0.7}
                    >
                        <Feather name="shield" size={s(20)} color={AppColors.second}/>
                        <AppText
                            variant="medium"
                            style={[styles.menuText, { color: AppColors.second },]}
                        >
                            Privacy Policy
                        </AppText>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.menuItem, styles.deleteButton]}
                        accessibilityRole="button"
                        disabled={isLoggingOut}
                        onPress={() => setDeleteVisible(true)}
                        activeOpacity={0.7}
                    >
                        <Feather name="trash-2" size={s(20)} color={AppColors.red} />
                        <AppText style={[styles.menuText, styles.deleteText]}>Request Account Deletion</AppText>
                    </TouchableOpacity>
                    <AppText style={styles.version}>Version {Constants.expoConfig?.version ?? '1.0.0'}</AppText>
                </View>
            </DrawerContentScrollView>
            <AccountDeletionModal visible={deleteVisible} onClose={() => setDeleteVisible(false)} />
        </AppSafeView>
    );
}

const styles = StyleSheet.create({
    safeView: {
        flex: 1,
        backgroundColor: AppColors.white,
    },

    container: {
        flexGrow: 1,
        justifyContent: 'space-between',
        paddingHorizontal: sharedPaddingHorizontal,
        paddingTop: s(5),
        paddingBottom: s(15),
        backgroundColor: AppColors.white,
    },

    profileBox: {
        alignItems: 'center',
    },

    avatar: {
        width: s(90),
        height: s(90),
        borderRadius: s(45),
        marginBottom: s(5),
        backgroundColor: AppColors.border,
    },

    name: {
        fontSize: s(20),
        color: AppColors.second,
        marginBottom: s(10),
        textAlign: 'center',
    },

    infoRow: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: s(7),
    },

    infoText: {
        flex: 1,
        marginLeft: s(13),
        fontSize: s(15),
        color: AppColors.medGray,
    },

    line: {
        height: StyleSheet.hairlineWidth,
        backgroundColor: AppColors.border,
        marginVertical: s(10),
    },

    menuItem: {
        minHeight: s(44),
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: s(8),
        paddingVertical: s(8),
        borderRadius: s(8),
    },

    activeMenuItem: {
        backgroundColor: `${AppColors.primary}15`,
    },

    menuText: {
        marginLeft: s(13),
        fontSize: s(15),
    },



    footer: { marginTop: s(20) },
    deleteButton: { backgroundColor: '#FDF1F0' },
    deleteText: { color: AppColors.red, flex: 1 },
    version: { textAlign: 'center', color: '#999CB5', fontSize: s(11), marginTop: s(8) },
    disabledButton: {
        opacity: 0.6,
    },
});