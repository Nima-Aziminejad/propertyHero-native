import React from 'react';
import {ActivityIndicator, Image, Pressable, StyleSheet, Text, View,} from 'react-native';
import { s, vs } from 'react-native-size-matters';
import { AppColors } from '../../styles/colors';
const GoogleSignInButton = ({onPress, disabled = false, loading = false,}) => {
    const isDisabled = disabled || loading;

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel="Continue with Google"
            accessibilityState={{
                disabled: isDisabled,
                busy: loading,
            }}
            disabled={isDisabled}
            onPress={onPress}
            style={({ pressed }) => [
                styles.button,
                (pressed || isDisabled) && styles.disabled,
            ]}
        >
            <View style={styles.content}>
                {loading ? (
                    <ActivityIndicator
                        size="small"
                        color={AppColors.second}
                    />
                ) : (
                    <Image
                        source={require('../../assets/icon/google-g.png')}
                        style={styles.icon}
                        resizeMode="contain"
                    />
                )}

                <Text style={styles.title}>
                    {loading
                        ? 'Connecting to Google...'
                        : 'Continue with Google'}
                </Text>
            </View>
        </Pressable>
    );
};

export default GoogleSignInButton;

const styles = StyleSheet.create({
    button: {
        width: '100%',
        height: vs(40),
        borderRadius: s(20),
        borderWidth: 1.5,
        borderColor: AppColors.second,
        backgroundColor: AppColors.white,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: vs(12),
    },
    content: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: s(10),
    },
    icon: {
        width: s(36),
        height: s(36),
    },
    title: {
        fontSize: s(15),
        fontWeight: '600',
        color: AppColors.second,
    },
    disabled: {
        opacity: 0.55,
    },
});
