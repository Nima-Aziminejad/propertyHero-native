import React from 'react';
import { TouchableOpacity, StyleSheet, View } from 'react-native';
import { s } from 'react-native-size-matters';
import AppText from '../texts/AppText';
import { AppColors } from '../../styles/colors';

const AppRadioButton = ({
                            label,
                            selected,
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
                    styles.circle,
                    selected && styles.circleSelected,
                    disabled && styles.disabled,
                ]}
            >
                {selected && <View style={styles.innerCircle} />}
            </View>

            {label && (
                <AppText style={[styles.label, disabled && styles.labelDisabled]}>
                    {label}
                </AppText>
            )}
        </TouchableOpacity>
    );
};

export default AppRadioButton;

const styles = StyleSheet.create({
    wrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(10),
    },
    circle: {
        width: s(22),
        height: s(22),
        borderRadius: s(11),
        borderWidth: 1.5,
        borderColor: AppColors.border,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: AppColors.white,
    },
    circleSelected: {
        borderColor: AppColors.primary,
    },
    innerCircle: {
        width: s(12),
        height: s(12),
        borderRadius: s(6),
        backgroundColor: AppColors.primary,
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