import React from 'react';

import {
    View,
    StyleSheet,
    Image,
    ScrollView,
    ActivityIndicator,
} from 'react-native';

import {s} from 'react-native-size-matters';
import {Ionicons} from '@expo/vector-icons';

import {
    sharedPaddingBottom,
    sharedPaddingHorizontal,
    sharedPaddingTop,
} from '../../styles/sharedStyles';

import {AppColors} from '../../styles/colors';
import AppText from '../texts/AppText';
import Item from './Item';

const capitalizeWords = (text = '') => {
    return String(text)
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean)
        .map((word) => (
            word.charAt(0).toUpperCase() +
            word.slice(1)
        ))
        .join(' ');
};

const safeValue = (value) => {
    if (
        value === null ||
        value === undefined ||
        value === ''
    ) {
        return 'Not provided';
    }

    return String(value);
};

const AppProfile = ({
                        user,
                        role = '',
                    }) => {
    if (!user) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator
                    size="large"
                    color={AppColors.primary}
                />

                <AppText style={styles.loadingText}>
                    Loading profile...
                </AppText>
            </View>
        );
    }

    const fullName = [
        capitalizeWords(user?.name),
        capitalizeWords(user?.family),
    ]
        .filter(Boolean)
        .join(' ');

    return (
        <View style={styles.container}>
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.box}>
                    <View style={styles.profileImageBox}>
                        <View style={styles.profileImageWrapper}>
                            {user?.photo ? (
                                <Image
                                    source={{
                                        uri: user.photo,
                                    }}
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

                        <AppText
                            variant="bold"
                            style={styles.userName}
                        >
                            {fullName || 'User'}
                        </AppText>

                        <AppText
                            variant="bold"
                            style={styles.userRole}
                        >
                            {capitalizeWords(role)}
                        </AppText>
                    </View>

                    <View style={styles.items}>
                        <Item
                            label="Email"
                            value={safeValue(user?.email)}
                        />

                        <Item
                            label="Phone"
                            value={safeValue(user?.phone)}
                        />

                        <Item
                            label="Gender"
                            value={safeValue(user?.gender)}
                        />

                        <Item
                            label="Address"
                            value={safeValue(user?.address)}
                        />

                        <Item
                            label="Postcode"
                            value={safeValue(user?.postcode)}
                        />
                    </View>
                </View>
            </ScrollView>
        </View>
    );
};

export default AppProfile;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: sharedPaddingHorizontal,
        paddingTop: sharedPaddingTop,
    },

    scrollContent: {
        flexGrow: 1,
        paddingBottom: sharedPaddingBottom,
    },

    box: {
        flexDirection: 'column',
        justifyContent: 'flex-start',
        alignItems: 'stretch',
        gap: s(4),
    },

    profileImageBox: {
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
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
        overflow: 'hidden',
        marginBottom: s(5),
    },

    profileImage: {
        width: '100%',
        height: '100%',
    },

    userName: {
        color: AppColors.second,
        fontSize: s(19),
        textAlign: 'center',
    },

    userRole: {
        color: AppColors.medGray,
        fontSize: s(16),
        textAlign: 'center',
    },

    items: {
        flexDirection: 'column',
        justifyContent: 'flex-start',
        alignItems: 'stretch',
        gap: s(13),
        marginTop: s(16),
    },

    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },

    loadingText: {
        marginTop: s(10),
        color: AppColors.second,
    },
});