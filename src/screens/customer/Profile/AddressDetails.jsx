import React, {useEffect, useMemo, useState} from 'react';
import {ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {useDispatch, useSelector} from 'react-redux';
import {Ionicons} from '@expo/vector-icons';
import {s} from 'react-native-size-matters';
import {showMessage} from 'react-native-flash-message';

import AppButton from '../../../components/buttons/AppButton';
import {customerApi} from '../../../api';
import {selectAuthUser, setUser} from '../../../store/reducers/authSlice';
import {sharedPaddingBottom, sharedPaddingHorizontal} from '../../../styles/sharedStyles';
import {AppColors} from '../../../styles/colors';

const AddressDetails = () => {
    const user = useSelector(selectAuthUser);
    const dispatch = useDispatch();
    const addresses = user?.addresses || [];

    const defaultId = useMemo(
        () => addresses.find((address) => address.is_default)?.id ?? addresses[0]?.id ?? null,
        [addresses]
    );
    const [selectedId, setSelectedId] = useState(defaultId);
    const [isSaving, setIsSaving] = useState(false);
    useEffect(() => {
        setSelectedId(defaultId);
    }, [defaultId]);
    useEffect(() => {
        if (!addresses.some(address => address.id === selectedId)) setSelectedId(defaultId);
    }, [addresses, selectedId, defaultId]);

    const selectedAddress = addresses.find((address) => address.id === selectedId);
    const selectedIsDefault = !!selectedAddress?.is_default;

    const handleConfirm = async () => {
        if (!selectedId || selectedIsDefault) return;

        try {
            setIsSaving(true);
            const response = await customerApi.makeDefaultAddress(selectedId);
            dispatch(setUser(response.user));
            showMessage({message: response.message || 'Default address updated.', type: 'success'});
        } catch (error) {
            showMessage({message: error?.message || 'Unable to update the default address.', type: 'danger'});
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <View style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <View style={styles.headingRow}>
                    <View style={styles.headingIcon}><Ionicons name="location-outline" size={s(20)} color={AppColors.primary}/></View>
                    <View style={styles.headingTextBox}>
                        <Text style={styles.heading}>Choose your default address</Text>
                        <Text style={styles.subheading}>The selected address will be used for your profile and future bookings.</Text>
                    </View>
                </View>

                {addresses.length === 0 ? (
                    <View style={styles.emptyBox}>
                        <Ionicons name="map-outline" size={s(30)} color={AppColors.medGray}/>
                        <Text style={styles.emptyText}>No saved addresses are available yet.</Text>
                    </View>
                ) : addresses.map((address) => {
                    const isSelected = address.id === selectedId;
                    return (
                        <TouchableOpacity
                            key={address.id}
                            activeOpacity={0.8}
                            disabled={isSaving}
                            onPress={() => setSelectedId(address.id)}
                            style={[styles.card, isSelected && styles.cardSelected]}
                        >
                            <View style={[styles.radio, isSelected && styles.radioSelected]}>
                                {isSelected && <View style={styles.radioDot}/>}
                            </View>
                            <View style={styles.cardBody}>
                                <View style={styles.cardTop}>
                                    <Text style={styles.addrLine}>{address.address}</Text>
                                    {address.is_default && (
                                        <View style={styles.badge}><Text style={styles.badgeText}>Default</Text></View>
                                    )}
                                </View>
                                {!!address.apartment_number && <Text style={styles.addrSub}>Unit {address.apartment_number}</Text>}
                                {!!address.postcode && <Text style={styles.addrSub}>Postcode {address.postcode}</Text>}
                            </View>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>

            {addresses.length > 0 && (
                <View style={styles.bottomBar}>
                    <AppButton
                        title={selectedIsDefault ? 'Current default address' : 'Use selected address'}
                        loading={isSaving}
                        disabled={!selectedId || selectedIsDefault || isSaving}
                        onPress={handleConfirm}
                    />
                </View>
            )}
        </View>
    );
};

export default AddressDetails;

const styles = StyleSheet.create({
    container: {flex: 1},
    scrollContent: {flexGrow: 1, paddingHorizontal: sharedPaddingHorizontal, paddingTop: s(14), paddingBottom: s(20)},
    headingRow: {flexDirection: 'row', alignItems: 'center', marginBottom: s(18)},
    headingIcon: {width: s(38), height: s(38), borderRadius: s(19), backgroundColor: '#FFF1EB', alignItems: 'center', justifyContent: 'center', marginRight: s(10)},
    headingTextBox: {flex: 1},
    heading: {fontSize: s(15), fontWeight: '700', color: AppColors.second},
    subheading: {fontSize: s(10.5), color: AppColors.medGray, lineHeight: s(15), marginTop: s(2)},
    card: {flexDirection: 'row', gap: s(11), backgroundColor: AppColors.white, borderWidth: s(1), borderColor: AppColors.border, borderRadius: s(13), padding: s(12), marginBottom: s(12)},
    cardSelected: {borderColor: AppColors.primary, borderWidth: s(1.5), backgroundColor: '#FFF9F6'},
    radio: {width: s(22), height: s(22), borderRadius: s(11), borderWidth: s(2), borderColor: AppColors.border, alignItems: 'center', justifyContent: 'center', marginTop: s(1)},
    radioSelected: {borderColor: AppColors.primary},
    radioDot: {width: s(10), height: s(10), borderRadius: s(5), backgroundColor: AppColors.primary},
    cardBody: {flex: 1},
    cardTop: {flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: s(8)},
    addrLine: {flex: 1, fontSize: s(12.5), fontWeight: '600', color: AppColors.second, lineHeight: s(17)},
    addrSub: {fontSize: s(10.5), color: AppColors.medGray, marginTop: s(4)},
    badge: {backgroundColor: AppColors.primary, borderRadius: s(100), paddingHorizontal: s(7), paddingVertical: s(3)},
    badgeText: {fontSize: s(8), fontWeight: '700', color: AppColors.white, textTransform: 'uppercase'},
    emptyBox: {alignItems: 'center', justifyContent: 'center', paddingVertical: s(45)},
    emptyText: {fontSize: s(12), color: AppColors.medGray, marginTop: s(10)},
    bottomBar: {paddingHorizontal: sharedPaddingHorizontal, paddingTop: s(10), paddingBottom: sharedPaddingBottom, borderTopWidth: s(1), borderTopColor: AppColors.blueGray, backgroundColor: AppColors.white},
});