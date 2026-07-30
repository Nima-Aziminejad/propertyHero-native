import React from 'react';

import {
    ActivityIndicator,
    Modal,
    Pressable,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';

import {Feather} from '@expo/vector-icons';
import {s} from 'react-native-size-matters';

import AppText from '../texts/AppText';
import {styles} from '../../styles/billingOverviewStyles';

const BillingConfirmationModal = ({
                                      visible,
                                      batch,
                                      loading,
                                      onClose,
                                      onConfirm,
                                  }) => {
    return (
        <Modal
            transparent
            visible={visible}
            animationType="fade"
            onRequestClose={
                loading
                    ? undefined
                    : onClose
            }
        >
            <View
                style={styles.modalOverlay}
            >
                <Pressable
                    style={
                        StyleSheet.absoluteFill
                    }
                    onPress={
                        loading
                            ? undefined
                            : onClose
                    }
                />

                <View
                    style={styles.modalCard}
                >
                    <View
                        style={styles.modalIcon}
                    >
                        <Feather
                            name="check"
                            size={s(26)}
                            color="#f4511e"
                        />
                    </View>

                    <AppText
                        style={styles.modalTitle}
                    >
                        Confirm payment batch
                    </AppText>

                    <AppText
                        style={
                            styles.modalMessage
                        }
                    >
                        Confirm that you have
                        reviewed{' '}
                        {batch?.invoice_number}{' '}
                        for{' '}
                        {
                            batch
                                ?.formatted_total_amount
                        }
                        .
                    </AppText>

                    <View
                        style={
                            styles.modalActions
                        }
                    >
                        <TouchableOpacity
                            disabled={loading}
                            style={
                                styles
                                    .modalCancelButton
                            }
                            onPress={onClose}
                        >
                            <AppText
                                style={
                                    styles
                                        .modalCancelText
                                }
                            >
                                Cancel
                            </AppText>
                        </TouchableOpacity>

                        <TouchableOpacity
                            disabled={loading}
                            style={
                                styles
                                    .modalConfirmButton
                            }
                            onPress={onConfirm}
                        >
                            {loading ? (
                                <ActivityIndicator
                                    size="small"
                                    color="#ffffff"
                                />
                            ) : (
                                <AppText
                                    style={
                                        styles
                                            .modalConfirmText
                                    }
                                >
                                    Confirm
                                </AppText>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
};

export default BillingConfirmationModal;