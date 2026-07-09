import React from 'react';
import { View, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { DrawerContentScrollView } from '@react-navigation/drawer';
import { useDispatch, useSelector } from 'react-redux';
import { Feather } from '@expo/vector-icons';
import { s } from 'react-native-size-matters';
import AppSafeView from "../components/views/AppSafeView";
import AppText from '../components/texts/AppText';
import { selectAuthUser, logout } from '../store/reducers/authSlice';
import { api } from '../api/client';
import { AppColors } from '../styles/colors';
import { IMAGES } from '../constants/image-paths';
import { sharedPaddingHorizontal } from '../styles/sharedStyles';

function DrawerMenuItem({ label, icon, routeName, navigation, activeRouteName }) {
    const isActive = activeRouteName === routeName;
    const color = isActive ? AppColors.primary : AppColors.second;

    return (
        <TouchableOpacity
            style={styles.menuItem}
            onPress={() => navigation.navigate(routeName)}
        >
            <Feather name={icon} size={24} color={color} />

            <AppText
                variant={isActive ? 'bold' : 'medium'}
                style={[styles.menuText, { color }]}
            >
                {label}
            </AppText>
        </TouchableOpacity>
    );
}

export default function CustomDrawerContent(props) {
    const { navigation, state, menuItems = [] } = props;

    const dispatch = useDispatch();
    const user = useSelector(selectAuthUser);

    const activeRouteName = state?.routeNames?.[state?.index];

    const handleLogout = async () => {
        try {
            await api.logout();
        } catch (error) {
            // logout locally anyway
        } finally {
            dispatch(logout());
        }
    };

    return (
        <AppSafeView>
            <DrawerContentScrollView
                {...props}
                contentContainerStyle={styles.container}
            >
                <View style={styles.profileBox}>
                    <Image source={IMAGES.user} style={styles.avatar} />

                    <AppText variant="bold" style={styles.name}>
                        {user?.name || 'User'}
                    </AppText>

                    <View style={styles.infoRow}>
                        <Feather name="phone" size={22} color={AppColors.medGray} />
                        <AppText style={styles.infoText}>
                            {user?.phone || 'N/A'}
                        </AppText>
                    </View>

                    <View style={styles.infoRow}>
                        <Feather name="mail" size={22} color={AppColors.medGray} />
                        <AppText style={styles.infoText}>
                            {user?.email || 'N/A'}
                        </AppText>
                    </View>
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

                <TouchableOpacity style={styles.menuItem} onPress={handleLogout}>
                    <Feather name="log-out" size={24} color={AppColors.second} />

                    <AppText style={[styles.menuText, { color: AppColors.second }]}>
                        Logout
                    </AppText>
                </TouchableOpacity>
            </DrawerContentScrollView>
        </AppSafeView>

    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: sharedPaddingHorizontal,
        backgroundColor: AppColors.white,
        paddingTop: s(5)
    },
    profileBox: {
        alignItems: 'center',
    },
    avatar: {
        width: s(90),
        height: s(90),
        borderRadius: s(50),
        marginBottom: s(5),
    },
    name: {
        fontSize: s(20),
        color: AppColors.second,
        marginBottom: s(10),
    },
    infoRow: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: s(5),
    },
    infoText: {
        marginLeft: s(13),
        fontSize: s(15),
        color: AppColors.medGray,
    },
    line: {
        height: 1,
        backgroundColor: AppColors.border,
        marginVertical: s(10),
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: s(8),
    },
    menuText: {
        marginLeft: s(13),
        fontSize: s(15),
    },
});