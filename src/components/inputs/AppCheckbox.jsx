import React from 'react';
import { TouchableOpacity, StyleSheet, View } from 'react-native';
import { s } from 'react-native-size-matters';
import AppText from '../texts/AppText';
import { AppColors } from '../../styles/colors';

const AppCheckbox = ({
                         label,
                         checked,
                         onPress,
                         disabled = false,
                         style,
                     }) => {
    return (
        <TouchableOpacity
            activeOpacity={0.8}
            onPress={onPress}
            disabled={disabled}
            style={[styles.wrapper, style]}
        >
            <View
                style={[
                    styles.box,
                    checked && styles.boxChecked,
                    disabled && styles.disabled,
                ]}
            >
                {checked && <AppText style={styles.check}>✓</AppText>}
            </View>

            {label && (
                <AppText style={[styles.label, disabled && styles.labelDisabled]}>
                    {label}
                </AppText>
            )}
        </TouchableOpacity>
    );
};

export default AppCheckbox;

const styles = StyleSheet.create({
    wrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(10),
    },
    box: {
        width: s(22),
        height: s(22),
        borderRadius: s(6),
        borderWidth: 1.5,
        borderColor: AppColors.border,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: AppColors.white,
    },
    boxChecked: {
        backgroundColor: AppColors.primary,
        borderColor: AppColors.primary,
    },
    check: {
        color: AppColors.white,
        fontSize: s(15),
        fontWeight: 'bold',
    },
    label: {
        fontSize: s(14),
        color: AppColors.black,
    },
    labelDisabled: {
        color: AppColors.medGray,
    },
    disabled: {
        backgroundColor: AppColors.disabledGray,
        borderColor: AppColors.disabledGray,
    },
});