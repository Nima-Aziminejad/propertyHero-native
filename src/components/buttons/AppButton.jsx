import React from 'react';
import { TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { vs, s } from 'react-native-size-matters';
import AppText from '../texts/AppText';
import { AppColors } from '../../styles/colors';

const AppButton = ({
                       onPress,
                       title,
                       style,
                       textStyle,
                       backgroundColor = AppColors.primary,
                       textColor = AppColors.white,
                       disabled = false,
                       loading = false,
                       fullWidth = true,
                       outline = false,
                   }) => {
    const isDisabled = disabled || loading;

    return (
        <TouchableOpacity
            onPress={onPress}
            activeOpacity={0.8}
            disabled={isDisabled}
            style={[
                styles.button,
                fullWidth ? styles.fullWidth : styles.autoWidth,
                outline && styles.outline,
                {
                    backgroundColor: isDisabled
                        ? AppColors.disabledGray
                        : outline
                            ? AppColors.white
                            : backgroundColor,
                    borderColor: isDisabled ? AppColors.disabledGray : backgroundColor,
                },
                style,
            ]}
        >
            {loading ? (
                <ActivityIndicator color={outline ? backgroundColor : AppColors.white} />
            ) : (
                <AppText
                    variant="bold"
                    style={[
                        styles.textTitle,
                        { color: outline ? backgroundColor : textColor },
                        textStyle,
                    ]}
                >
                    {title}
                </AppText>
            )}
        </TouchableOpacity>
    );
};

export default AppButton;

const styles = StyleSheet.create({
    button: {
        height: vs(40),
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: s(6),
        alignSelf: 'center',
        paddingHorizontal: s(20),
        borderWidth: 1,
    },
    fullWidth: {
        width: '100%',
        borderRadius: s(21)
    },
    autoWidth: {
        alignSelf: 'flex-start',
    },
    outline: {
        borderWidth: 1.5,
    },
    textTitle: {
        fontSize: s(16),
    },
});