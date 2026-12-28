import React from 'react';
import {View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {s} from 'react-native-size-matters';
import Modal from 'react-native-modal';

import AppButton from '../buttons/AppButton';
import AppText from '../texts/AppText';
import {AppColors} from '../../styles/colors';
import {styles} from '../../styles/bookingDetailsStyles';

const PauseJobModal = ({
                           visible,
                           reviewSimulation = false,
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
                        name="pause-circle-outline"
                        size={s(42)}
                        color={AppColors.primary}
                    />
                </View>

                <AppText
                    variant="bold"
                    style={styles.finishModalTitle}
                >
                    Pause job?
                </AppText>

                <AppText
                    variant="medium"
                    style={styles.finishModalMessage}
                >
                    {reviewSimulation
                        ? 'This demo job can be resumed without GPS validation.'
                        : 'While this job is paused, you may leave the job location. You must return close to the property before you can resume.'}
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
                        title="Pause Job"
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

export default PauseJobModal;