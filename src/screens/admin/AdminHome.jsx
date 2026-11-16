
import React from 'react';
import {View, StyleSheet} from 'react-native';
import {useSelector} from 'react-redux';
import {s} from 'react-native-size-matters';

import {selectAuthUser} from '../../store/reducers/authSlice';
import AppText from '../../components/texts/AppText';
import {AppColors} from '../../styles/colors';
import {
    sharedPaddingHorizontal,
    sharedPaddingTop,
} from '../../styles/sharedStyles';

const AdminHome = () => {
    const user = useSelector(selectAuthUser);

    const fullName = [
        user?.name,
        user?.family,
    ].filter(Boolean).join(' ').trim();

    return (
        <View style={styles.container}>
            <AppText
                variant="bold"
                style={styles.title}
            >
                Welcome Home
            </AppText>

            <AppText style={styles.description}>
                {fullName
                    ? `Welcome back, ${fullName}!`
                    : 'Welcome to Property Hero!'}
            </AppText>

            <AppText style={styles.subtitle}>
                Property Hero Administration
            </AppText>
        </View>
    );
};

export default AdminHome;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: sharedPaddingHorizontal,
        paddingTop: sharedPaddingTop,
        backgroundColor: AppColors.white,
    },
    title: {
        fontSize: s(26),
        color: AppColors.second,
        marginBottom: s(10),
    },
    description: {
        fontSize: s(16),
        color: AppColors.second,
        marginBottom: s(8),
    },
    subtitle: {
        fontSize: s(13),
        color: AppColors.medGray,
    },
});
