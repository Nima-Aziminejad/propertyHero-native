import React from 'react';
import {StyleSheet, TouchableOpacity} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {s} from 'react-native-size-matters';
import {AppColors} from '../styles/colors';

// Shared hamburger for native-stack and Drawer headers (Provider, Customer, Admin).
// Mirrors the original Provider Dashboard appearance on both iOS and Android.
export default function HeaderMenuButton({onPress}) {
    return (
        <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Open menu"
            onPress={onPress}
            style={styles.menuButton}
            hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
        >
            <Ionicons name="menu" size={26} color={AppColors.second}/>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    menuButton: {
        marginLeft: s(8),
        paddingRight: s(12),
        paddingVertical: s(6),
        transform: [
            { translateY: 2 },
        ],
    },
});