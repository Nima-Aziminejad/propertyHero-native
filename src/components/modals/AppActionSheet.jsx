import React from 'react';
import {
    View,
    TouchableOpacity,
    StyleSheet,
} from 'react-native';
import Modal from 'react-native-modal';
import {s} from 'react-native-size-matters';
import {AppColors} from '../../styles/colors';
import AppText from '../texts/AppText';
import {sharedPaddingBottom} from "../../styles/sharedStyles";

const AppActionSheet = ({
                            visible,
                            title,
                            actions = [],
                            onClose,
                        }) => {

    return (
        <Modal
            isVisible={visible}
            onBackdropPress={onClose}
            onBackButtonPress={onClose}
            style={styles.modal}
            animationIn="slideInUp"
            animationOut="slideOutDown"
            backdropTransitionOutTiming={0}
            useNativeDriver
        >
            <View style={styles.container}>

                {!!title && (
                    <AppText
                        variant="bold"
                        style={styles.title}
                    >
                        {title}
                    </AppText>
                )}

                {actions.map((action, index) => (

                    <TouchableOpacity
                        key={index}
                        style={styles.action}
                        activeOpacity={0.7}
                        onPress={() => {
                            onClose?.();
                            action.onPress?.();
                        }}
                    >
                        {action.icon && (
                            <View style={styles.icon}>
                                {action.icon}
                            </View>
                        )}

                        <AppText
                            variant="medium"
                            style={[
                                styles.actionText,
                                action.destructive && {
                                    color: AppColors.error ?? '#E53935',
                                },
                            ]}
                        >
                            {action.title}
                        </AppText>

                    </TouchableOpacity>

                ))}

                <TouchableOpacity
                    style={styles.cancelButton}
                    onPress={onClose}
                >
                    <AppText
                        variant="bold"
                        style={styles.cancelText}
                    >
                        Cancel
                    </AppText>
                </TouchableOpacity>

            </View>
        </Modal>
    );
};

export default AppActionSheet;

const styles = StyleSheet.create({

    modal: {
        justifyContent: 'flex-end',
        margin: 0,
    },

    container: {
        backgroundColor: AppColors.white,
        borderTopLeftRadius: s(24),
        borderTopRightRadius: s(24),
        paddingHorizontal: s(15),
        paddingTop: s(10),
        paddingBottom: sharedPaddingBottom,
    },

    title: {
        textAlign: 'center',
        fontSize: s(17),
        marginBottom: s(10),
        color: AppColors.second,
    },

    action: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: s(10),
    },

    icon: {
        width: s(35),
        alignItems: 'center',
    },

    actionText: {
        fontSize: s(16),
        color: AppColors.second,
    },

    cancelButton: {
        marginTop: s(12),
        backgroundColor: AppColors.primary,
        paddingVertical: s(10),
        borderRadius: s(10),
        alignItems: 'center',
    },

    cancelText: {
        color: AppColors.white,
        fontSize: s(15),
    },

});