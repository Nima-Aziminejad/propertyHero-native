
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Image,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';

import { s, vs } from 'react-native-size-matters';

const AppleSignInButton = ({
                               onPress,
                               disabled = false,
                               loading = false,
                           }) => {
    const [available, setAvailable] = useState(false);

    useEffect(() => {
        if (Platform.OS !== 'ios') return;

        let mounted = true;

        const AppleAuthentication =
            require('expo-apple-authentication');

        AppleAuthentication.isAvailableAsync()
            .then((supported) => {
                if (mounted) setAvailable(supported);
            })
            .catch(() => {
                if (mounted) setAvailable(false);
            });

        return () => {
            mounted = false;
        };
    }, []);

    if (Platform.OS !== 'ios' || !available) {
        return null;
    }

    const isDisabled = disabled || loading;

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel="Continue with Apple"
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
                        color="#000000"
                    />
                ) : (
                    <Image
                        source={require('../../assets/icon/apple.png')}
                        style={styles.icon}
                        resizeMode="contain"
                    />
                )}

                <Text style={styles.title}>
                    {loading
                        ? 'Connecting to Apple...'
                        : 'Continue with Apple'}
                </Text>
            </View>
        </Pressable>
    );
};

export default AppleSignInButton;

const styles = StyleSheet.create({
    button: {
        width: '100%',
        height: vs(40),
        borderRadius: s(20),
        borderWidth: 1.5,
        borderColor: '#000000',
        backgroundColor: '#FFFFFF',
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
        color: '#000000',
    },
    disabled: {
        opacity: 0.55,
    },
});
