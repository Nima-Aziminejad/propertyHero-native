import React from 'react'
import {View, StyleSheet, Image} from 'react-native'
import {sharedPaddingBottom, sharedPaddingHorizontal, sharedPaddingTop} from "../../styles/sharedStyles";
import {useSelector} from "react-redux";
import {selectAuthUser} from "../../store/reducers/authSlice";
import {s} from "react-native-size-matters";
import {Ionicons} from "@expo/vector-icons";
import {AppColors} from "../../styles/colors";
import AppText from "../../components/texts/AppText";

const ProviderProfile = () => {
    const user = useSelector(selectAuthUser);
    return (
        <View style={styles.container}>
            <View style={styles.box}>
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
                <InfoRow label="First Name" value={user.name} />
                <InfoRow label="Last Name" value={user.family} />
                <InfoRow label="Email" value={user.email} />
                <InfoRow label="Phone no." value={user.phone} />
                <InfoRow label="Gender" value={user.gender} />
                <InfoRow label="Address" value={user.address} />
                <InfoRow label="Postcode" value={user.postcode} />
            </View>
        </View>
    )
}


const InfoRow = ({label, value, extra, avatar}) => (
    <View style={styles.infoRow}>
        <AppText variant="bold" style={styles.infoLabel}>
            {label}
        </AppText>

        <View style={styles.infoValueWrapper}>
            <AppText variant="medium" style={styles.infoValue}>
                {value}
            </AppText>
        </View>
    </View>
);

export default ProviderProfile

const styles = StyleSheet.create({
    container:{
        flex: 1,
        paddingHorizontal: sharedPaddingHorizontal,
        paddingTop: sharedPaddingTop,
        paddingBottom: sharedPaddingBottom
    },
    box:{
        flex: 1,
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
        marginBottom: s(20)
    },

    profileImage: {
        width: '100%',
        height: '100%',
    },
    infoRow: {
        flexDirection: 'row',
        marginBottom: s(10),
    },

    infoLabel: {
        width: '34%',
        fontSize: s(16),
        color: AppColors.black,
    },
    infoValueWrapper: {
        flex: 1,
    },

    infoValue: {
        fontSize: s(15),
        color: AppColors.medGray,
    },
})