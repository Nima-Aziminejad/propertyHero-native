import React from 'react'
import {View, StyleSheet, Text} from 'react-native'
import AppText from "../texts/AppText";
import {AppColors} from "../../styles/colors";
import {s,vs} from 'react-native-size-matters';
import {Ionicons} from '@expo/vector-icons';

const getIcon = (label = '') => {
    switch (label.trim().toLowerCase()) {
        case 'name':
            return 'person-outline';
        case 'email':
            return 'mail-outline';
        case 'phone':
            return 'call-outline';
        case 'address':
            return 'location-outline';
        case 'gender':
            return 'male-female-outline';
        case 'postcode':
        case 'postal code':
        case 'zip':
        case 'zip code':
            return 'map-outline';
        default:
            return 'information-circle-outline';
    }
};

const Item = ({label, value}) => {
    return (
        <View style={styles.container}>
            <View style={styles.labelContainer}>
                <Ionicons
                    name={getIcon(label)}
                    size={s(18)}
                    color={AppColors.medGray}
                />
                <AppText style={styles.label}>{label}</AppText>
            </View>
            <Text style={styles.value}>{value}</Text>
        </View>
    )
}

export default Item

const styles = StyleSheet.create({
    container:{
      flexDirection: "column",
      justifyContent: 'flex-start',
      alignItems: "stretch"
    },
    labelContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: vs(2),
        paddingLeft: s(5)
    },
    label: {
        color: AppColors.medGray,
        fontSize: s(16),
        paddingLeft: s(3),
    },
    value: {
        backgroundColor: AppColors.blueGray,
        paddingVertical: vs(9),
        paddingHorizontal: s(10),
        borderRadius: s(7),
        fontSize: s(15),
    },
})