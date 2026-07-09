import React from 'react';
import { View, Image, ActivityIndicator, StyleSheet } from 'react-native';
import { IMAGES } from '../../constants/image-paths';
import { AppColors } from '../../styles/colors';

export default function AuthSplash() {
    return (
        <View style={styles.wrap}>
            <Image source={IMAGES.splash} style={styles.logo} resizeMode="contain" />
        </View>
    );
}
const styles = StyleSheet.create({
    wrap: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: AppColors.white,
    },
    logo: {
        width: '100%',
        height: '100%',
    },
});
