import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
// swap for @expo/vector-icons if using Expo:
import Icon from '@expo/vector-icons/Feather';
import {AppColors} from "../../styles/colors";
import {s, vs} from 'react-native-size-matters'
export function ProfileMenuRow({ icon, title, subtitle, onPress, style }) {
    return (
        <Pressable
            onPress={onPress}
            style={({ pressed }) => [
                styles.row,
                pressed && styles.rowPressed,
                style,
            ]}
            accessibilityRole="button"
            accessibilityLabel={title}
        >
            <View style={styles.iconWrap}>
                <Icon name={icon} size={s(18)} color="#185FA5" />
            </View>

            <View style={styles.textWrap}>
                <Text style={styles.title}>{title}</Text>
                {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
            </View>

            <Icon name="chevron-right" size={s(18)} style={styles.arrowIcon} />
        </Pressable>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingRight: s(20)
    },

    iconWrap: {
        width: s(40),
        height: s(40),
        borderRadius: s(8),
        backgroundColor: AppColors.blueGray,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: s(10),
    },
    textWrap: {
        flex: 1,
    },
    title: {
        fontSize: s(14),
        fontWeight: '500',
        color: AppColors.second,
    },
    subtitle: {
        fontSize: s(11),
        color: AppColors.medGray,
        marginTop: vs(2),
    },
    arrowIcon:{
        color:AppColors.second,

    }
});