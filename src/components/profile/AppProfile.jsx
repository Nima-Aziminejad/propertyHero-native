import React from 'react'
import {View, StyleSheet, Image, ScrollView} from 'react-native'
import {sharedPaddingBottom, sharedPaddingHorizontal, sharedPaddingTop} from "../../styles/sharedStyles";
import {s, vs} from 'react-native-size-matters'
import {AppColors} from "../../styles/colors";
import {Ionicons} from "@expo/vector-icons";
import AppText from "../texts/AppText";
import Item from "./Item";

const AppProfile = ({user,role}) => {
    const capitalizeWords = (text = '') => {
        return text.trim().toLowerCase().split(/\s+/)
            .map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
    };
    return (
        <View style={styles.container}>
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.box}>
                    <View style={styles.profileImageBox}>
                        <View style={styles.profileImageWrapper}>
                            {user.photo ? (
                                <Image
                                    source={{ uri: user.photo }}
                                    style={styles.profileImage}
                                    resizeMode="cover"
                                />
                            ) : (
                                <Ionicons
                                    name="person"
                                    size={s(45)}
                                    color="#3f5663"
                                />
                            )}
                        </View>
                        <View>
                            <AppText variant='bold' style={styles.userName}>{capitalizeWords(user.name)} {capitalizeWords(user.family)}</AppText>
                        </View>
                        <View>
                            <AppText variant='bold' style={styles.userRole}>{capitalizeWords(role)}</AppText>
                        </View>
                    </View>
                    <View style={styles.items}>
                        <Item label="Email" value={user.email} />
                        <Item label="Phone" value={user.phone} />
                        <Item label="Gender" value={user.gender} />
                        <Item label="Address" value={user.address} />
                        <Item label="Postcode" value={user.postcode} />
                    </View>
                </View>npx expo-doctor
            </ScrollView>

        </View>
    )
}

export default AppProfile

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: sharedPaddingHorizontal,
        paddingTop: sharedPaddingTop,
    },
    scrollContent: {
        paddingBottom: sharedPaddingBottom,
        flexGrow: 1,
    },
    box: {
        flexDirection: "column",
        justifyContent: "flex-start",
        alignItems: "stretch",
        gap: s(4),
    },
    profileImageBox:{
        flexDirection: 'column',
        justifyContent: "center",
        alignItems: 'center',
        gap: 0
    },
    profileImageWrapper: {
        width: s(90),
        height: s(90),
        borderRadius: s(45),
        backgroundColor: '#EAF0F5',
        borderWidth: s(6),
        borderColor: AppColors.white,
        alignItems: 'center',
        justifyContent: 'center',
        alignSelf: 'center',
        overflow: 'hidden',
        marginBottom: s(5)
    },
    userName:{
        color: AppColors.second,
        fontSize: s(19)
    },
    userRole:{
        color: AppColors.medGray,
        fontSize: s(16)
    },
    items:{
        flexDirection: "column",
        justifyContent: "flex-start",
        alignItems: 'stretch',
        gap: s(13)
    }
})