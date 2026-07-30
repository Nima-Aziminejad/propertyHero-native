import React from 'react';

import {
    ActivityIndicator,
    TouchableOpacity,
    View,
} from 'react-native';

import {Feather} from '@expo/vector-icons';
import {s} from 'react-native-size-matters';

import AppText from '../texts/AppText';
import {styles} from '../../styles/billingOverviewStyles';

const BillingBatchCard = ({
                              batch,
                              confirming,
                              downloading,
                              onConfirm,
                              onDownload,
                          }) => {
    const isPaid =
        batch.status === 'paid';

    const canConfirm =
        batch.actions?.can_confirm === true;

    return (
        <View style={styles.card}>
            <View
                style={styles.cardHeader}
            >
                <AppText
                    style={
                        styles.invoiceNumber
                    }
                >
                    {batch.invoice_number}
                </AppText>

                <View
                    style={[
                        styles.statusBadge,

                        isPaid
                            ? styles.paidBadge
                            : styles.pendingBadge,
                    ]}
                >
                    <AppText
                        style={[
                            styles.statusText,

                            isPaid
                                ? styles.paidText
                                : styles.pendingText,
                        ]}
                    >
                        {batch.status_label}
                    </AppText>
                </View>
            </View>

            <View style={styles.periodRow}>
                <Feather
                    name="calendar"
                    size={s(14)}
                    color="#667085"
                />

                <AppText
                    style={styles.periodText}
                >
                    {batch.period?.display}
                </AppText>
            </View>

            <AppText
                style={styles.amountText}
            >
                {
                    batch
                        .formatted_total_amount
                }
            </AppText>

            {batch.confirmation_text ? (
                <View
                    style={
                        styles.confirmationRow
                    }
                >
                    <Feather
                        name="check"
                        size={s(14)}
                        color="#4d7c0f"
                    />

                    <AppText
                        style={
                            styles
                                .confirmationText
                        }
                    >
                        {
                            batch
                                .confirmation_text
                        }
                    </AppText>
                </View>
            ) : null}

            <View
                style={styles.actionsRow}
            >
                <TouchableOpacity
                    activeOpacity={0.8}
                    disabled={
                        downloading ||
                        confirming
                    }
                    style={
                        styles.downloadButton
                    }
                    onPress={onDownload}
                >
                    {downloading ? (
                        <ActivityIndicator
                            size="small"
                            color="#08114f"
                        />
                    ) : (
                        <>
                            <Feather
                                name="download"
                                size={s(16)}
                                color="#08114f"
                            />

                            <AppText
                                style={
                                    styles
                                        .downloadText
                                }
                            >
                                Download
                            </AppText>
                        </>
                    )}
                </TouchableOpacity>

                {canConfirm ? (
                    <TouchableOpacity
                        activeOpacity={0.85}
                        disabled={
                            confirming ||
                            downloading
                        }
                        style={
                            styles.confirmButton
                        }
                        onPress={onConfirm}
                    >
                        {confirming ? (
                            <ActivityIndicator
                                size="small"
                                color="#ffffff"
                            />
                        ) : (
                            <>
                                <Feather
                                    name="check"
                                    size={s(17)}
                                    color="#ffffff"
                                />

                                <AppText
                                    style={
                                        styles
                                            .confirmText
                                    }
                                >
                                    Confirm
                                </AppText>
                            </>
                        )}
                    </TouchableOpacity>
                ) : null}
            </View>
        </View>
    );
};

export default BillingBatchCard;