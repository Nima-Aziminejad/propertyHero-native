import React from 'react';
import {View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {s} from 'react-native-size-matters';
import Modal from 'react-native-modal';
import AppButton from '../buttons/AppButton';
import AppText from '../texts/AppText';
import {AppColors} from '../../styles/colors';
import {styles} from '../../styles/bookingDetailsStyles';

const FinishJobModal = ({
    visible,
    loading,
    onClose,
    onConfirm,
}) => {
    const handleClose = () => {
        if (!loading) {
            onClose();
        }
    };

    return (
        <Modal
            isVisible={visible}
            onBackdropPress={handleClose}
            onBackButtonPress={handleClose}
            useNativeDriver
            hideModalContentWhileAnimating
        >
            <View style={styles.finishModal}>
                <View style={styles.finishModalIcon}>
                    <Ionicons
                        name="checkmark-circle-outline"
                        size={s(42)}
                        color={AppColors.primary}
                    />
                </View>

                <AppText variant="bold" style={styles.finishModalTitle}>
                    Finish job?
                </AppText>

                <AppText variant="medium" style={styles.finishModalMessage}>
                    Are you sure you have completed this job? Your completion
                    time will be recorded.
                </AppText>

                <View style={styles.finishModalActions}>
                    <AppButton
                        title="Cancel"
                        onPress={handleClose}
                        disabled={loading}
                        outline
                        fullWidth={false}
                        style={styles.finishModalButton}
                        textStyle={styles.finishModalButtonText}
                    />

                    <AppButton
                        title="Finish Job"
                        onPress={onConfirm}
                        loading={loading}
                        disabled={loading}
                        fullWidth={false}
                        style={styles.finishModalButton}
                        textStyle={styles.finishModalButtonText}
                    />
                </View>
            </View>
        </Modal>
    );
};

export default FinishJobModal;
