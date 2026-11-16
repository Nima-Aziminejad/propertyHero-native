import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import {deactivatePushNotifications,} from '../../services/pushNotificationService';
import AppSaveView from '../../components/views/AppSafeView';
import AppText from '../../components/texts/AppText';
import AppButtons from '../../components/buttons/AppButton';
import { IMAGES } from '../../constants/image-paths';
import { AppColors } from '../../styles/colors';
import { s, vs } from 'react-native-size-matters';
import { useDispatch, useSelector } from 'react-redux';
import { logout, selectAuthUser } from '../../store/reducers/authSlice';
import { getUserRoles } from '../../utils/roles';
import {authApi} from "../../api";

export default function HomeTemplate({ title, subtitle }) {
    const dispatch = useDispatch();
    const user = useSelector(selectAuthUser);
    const roles = getUserRoles(user).join(', ') || 'No role found';

    const handleLogout = async () => {
        try {
            await deactivatePushNotifications();
            await authApi.logout();
        } catch {
            // Local logout should still work if the network request fails.
        } finally {
            dispatch(logout());
        }
    };

    return (
        <AppSaveView style={styles.container}>
            <Image source={IMAGES.appLogo} style={styles.logo} resizeMode="contain" />
            <View style={styles.card}>
                <AppText variant="bold" style={styles.title}>{title}</AppText>
                <AppText style={styles.subtitle}>{subtitle}</AppText>
                <AppText style={styles.detail}>Logged in as: {user?.name || user?.email || 'User'}</AppText>
                <AppText style={styles.detail}>Role: {roles}</AppText>
            </View>
            <AppButtons title="Logout" onPress={handleLogout} backgroundColor={AppColors.second} />
        </AppSaveView>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: s(16),
        alignItems: 'center',
        justifyContent: 'center',
    },
    logo: {
        width: s(160),
        height: s(110),
        marginBottom: vs(24),
    },
    card: {
        width: '100%',
        backgroundColor: AppColors.white,
        borderWidth: 1,
        borderColor: AppColors.border,
        borderRadius: s(18),
        padding: s(18),
        marginBottom: vs(20),
    },
    title: {
        color: AppColors.second,
        fontSize: s(22),
        marginBottom: vs(8),
    },
    subtitle: {
        color: AppColors.medGray,
        marginBottom: vs(14),
    },
    detail: {
        fontSize: s(14),
        marginBottom: vs(6),
    },
});
