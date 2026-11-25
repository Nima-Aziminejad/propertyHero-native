import {useActiveScreenEffect} from '../../../hooks/useActiveScreenEffect';
import React, {useCallback, useMemo, useRef, useState} from 'react';
import {
    ActivityIndicator,
    Image,
    KeyboardAvoidingView,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
    useWindowDimensions,
} from 'react-native';

import {Feather} from '@expo/vector-icons';
import {s, vs} from 'react-native-size-matters';
import RenderHtml from 'react-native-render-html';
import {showMessage} from 'react-native-flash-message';

import {customerApi} from '../../../api';
import AppButton from '../../../components/buttons/AppButton';
import AppTextInput from '../../../components/inputs/AppTextInput';
import AppText from '../../../components/texts/AppText';

import {AppColors} from '../../../styles/colors';

import {
    sharedPaddingBottom,
    sharedPaddingHorizontal,
    sharedPaddingTop,
} from '../../../styles/sharedStyles';


const formatDateTime = (value) => {
    if (!value) {
        return '';
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return '';
    }

    return date.toLocaleString('en-AU', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });
};


const money = (value) => {
    if (
        value === null
        || value === undefined
        || value === ''
    ) {
        return null;
    }

    const amount = Number(value);

    return Number.isFinite(amount)
        ? `$${amount.toFixed(2)}`
        : `$${value}`;
};


const durationText = (minutes) => {
    const total = Number(minutes);

    if (
        !Number.isFinite(total)
        || total <= 0
    ) {
        return null;
    }

    const hours = Math.floor(total / 60);
    const mins = total % 60;

    if (hours && mins) {
        return `${hours}h ${mins}m`;
    }

    if (hours) {
        return `${hours} hour${hours === 1 ? '' : 's'}`;
    }

    return `${mins} minutes`;
};


const statusTheme = (key) => {
    switch (key) {
        case 'accepted':
            return {
                bg: `${AppColors.green}1F`,
                fg: AppColors.green,
            };

        case 'rejected':
            return {
                bg: `${AppColors.red}1F`,
                fg: AppColors.red,
            };

        case 'waiting_customer':
            return {
                bg: `${AppColors.blue}1F`,
                fg: AppColors.blue,
            };

        case 'waiting_admin':
            return {
                bg: `${AppColors.yellow}45`,
                fg: AppColors.second,
            };

        default:
            return {
                bg: AppColors.lightGray,
                fg: AppColors.darkGray,
            };
    }
};


const TimelineItem = ({item}) => {
    const {width} = useWindowDimensions();
    const isCustomer = item.sender_type === 'customer';
    const title = isCustomer ? 'You' : item.sender_type === 'admin' ? 'Property Hero' : 'System';
    const price = money(item.price);
    const duration = durationText(item.duration_minutes);
    const hasTerms = Boolean(price || duration || item.scheduled_display || item.conditions);

    return (
        <View
            style={[
                styles.timelineItem,
                isCustomer ? styles.customerTimeline : styles.adminTimeline,
            ]}
        >
            <View style={styles.timelineHeader}>
                <AppText
                    variant="bold"
                    style={styles.timelineTitle}
                >
                    {title}
                </AppText>

                <AppText style={styles.timelineDate}>
                    {formatDateTime(item.created_at)}
                </AppText>
            </View>

            <AppText style={styles.timelineType}>
                {String(item.type || '')
                    .replace(/_/g, ' ')
                    .toUpperCase()}
            </AppText>

            {item.message ? (
                <View style={styles.timelineMessage}>
                    <RenderHtml
                        contentWidth={width - s(70)}
                        source={{
                            html: item.message,
                        }}
                        tagsStyles={{
                            body: {
                                fontSize: s(12),
                                color: AppColors.darkGray,
                                lineHeight: vs(18),
                                margin: 0,
                                padding: 0,
                            },

                            p: {
                                marginTop: 0,
                                marginBottom: vs(6),
                            },

                            strong: {
                                fontWeight: '700',
                            },

                            ul: {
                                marginTop: vs(4),
                                marginBottom: vs(4),
                            },

                            ol: {
                                marginTop: vs(4),
                                marginBottom: vs(4),
                            },

                            li: {
                                marginBottom: vs(3),
                            },
                        }}
                    />
                </View>
            ) : null}

            {hasTerms && !isCustomer ? (
                <View style={styles.termsBox}>
                    {price ? (
                        <Term
                            icon="dollar-sign"
                            text={price}
                        />
                    ) : null}

                    {duration ? (
                        <Term
                            icon="clock"
                            text={duration}
                        />
                    ) : null}

                    {item.scheduled_display ? (
                        <Term
                            icon="calendar"
                            text={item.scheduled_display}
                        />
                    ) : null}

                    {item.conditions ? (
                        <Term
                            icon="check-square"
                            text={item.conditions}
                        />
                    ) : null}
                </View>
            ) : null}
        </View>
    );
};


const Term = ({icon, text,}) => (
    <View style={styles.termRow}>
        <Feather
            style={styles.termIcon}
            name={icon}
            size={14}
            color={AppColors.second}
        />

        <AppText style={styles.termText}>
            {text}
        </AppText>
    </View>
);


const CustomerQuoteDetails = ({route,}) => {

    const quoteId = route?.params?.quoteId;
    const [quote, setQuote] = useState(null);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading,] = useState(false);
    const [error, setError] = useState(null);

    const [acceptVisible, setAcceptVisible,] = useState(false);
    const [cancelVisible, setCancelVisible,] = useState(false);
    const [counterVisible, setCounterVisible,] = useState(false);
    const [rejectVisible, setRejectVisible,] = useState(false);
    const [counterMessage, setCounterMessage,] = useState('');
    const [counterPrice, setCounterPrice,] = useState('');
    const [counterDuration, setCounterDuration,] = useState('');
    const [counterDate, setCounterDate,] = useState('');
    const [counterTime, setCounterTime,] = useState('');
    const [counterConditions, setCounterConditions,] = useState('');
    const [rejectReason, setRejectReason,] = useState('');

    const quoteRequestId = useRef(0);
    const loadQuote = useCallback(async (signal) => {
            const requestId = ++quoteRequestId.current;
            if (!quoteId) {
                setError('Quote ID is missing.');
                setLoading(false);
                return;
            }
            setError(null);
            try {
                const data = await customerApi.quote({quoteId, signal});
                if (!signal?.aborted && requestId === quoteRequestId.current) setQuote(data);
            } catch (requestError) {
                if (!signal?.aborted && requestId === quoteRequestId.current) setError(requestError?.message || 'Unable to load this quote.');
            } finally {
                if (!signal?.aborted && requestId === quoteRequestId.current) setLoading(false);
            }

        }, [quoteId]
    );
    useActiveScreenEffect(useCallback(() => {
            setLoading(true);
            const controller = new AbortController();
            void loadQuote(controller.signal);
            return () => controller.abort();
        }, [loadQuote])
    );


    const status = useMemo(() => statusTheme(
            quote?.last_action?.key
        ), [quote?.last_action?.key]
    );
    const perform = useCallback(async (callback, successMessage = 'Quote updated successfully.') => {
            setActionLoading(true);
            setError(null);
            try {
                const response = await callback();
                await loadQuote();
                showMessage({
                    message: response?.message || successMessage,
                    type: 'success',
                    icon: 'success',
                    duration: 3000
                });
                return true;

            } catch (requestError) {
                const message = requestError?.message || 'Unable to update this quote.';
                setError(message);
                showMessage({
                    message,
                    type: 'danger',
                    icon: 'danger',
                    duration: 3500
                });
                return false;

            } finally {
                setActionLoading(false);
            }

        },
        [loadQuote]
    );
    const lastProposal = useMemo(() => {
        const messages = Array.isArray(quote?.messages) ? quote.messages : [];
        return [...messages]
            .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
            .find((message) =>
                ['offer', 'counter_offer'].includes(message.type)
            ) ?? null;

    }, [quote?.messages]);

    const accept = useCallback(async () => {
            const ok = await perform(() =>
                    customerApi.acceptQuote({quoteId,}),
                'Quote accepted successfully.'
            );
            if (ok) {
                setAcceptVisible(false);
            }
        }, [perform, quoteId,]
    );

    const cancel = useCallback(async () => {
            const ok = await perform(() => customerApi.cancelQuote({quoteId,}),
                'Quote request cancelled.'
            );
            if (ok) {
                setCancelVisible(false);
            }
        }, [perform, quoteId,]
    );


    /*
     * Reject
     */

    const submitReject = useCallback(
        async () => {

            const ok = await perform(
                () =>
                    customerApi.rejectQuote({
                        quoteId,
                        reason:
                            rejectReason.trim()
                            || null,
                    }),
                'Quote rejected successfully.'
            );

            if (ok) {
                setRejectVisible(false);
                setRejectReason('');
            }

        },
        [
            perform,
            quoteId,
            rejectReason,
        ]
    );


    /*
     * Counter
     */

    const submitCounter = useCallback(
        async () => {

            if (!counterMessage.trim()) {

                showMessage({
                    message: 'Please enter your requested changes.',
                    type: 'warning',
                    icon: 'warning',
                    duration: 3000,
                });

                return;
            }

            if (
                (counterDate && !counterTime)
                || (!counterDate && counterTime)
            ) {

                showMessage({
                    message: 'Please enter both date and time.',
                    type: 'warning',
                    icon: 'warning',
                    duration: 3000,
                });

                return;
            }

            const ok = await perform(
                () =>
                    customerApi.counterQuote({
                        quoteId,

                        price:
                            counterPrice.trim()
                            || null,

                        durationMinutes:
                            counterDuration.trim()
                            || null,

                        date:
                            counterDate.trim()
                            || null,

                        time:
                            counterTime.trim()
                            || null,

                        conditions:
                            counterConditions.trim()
                            || null,

                        message:
                            counterMessage.trim(),
                    }),

                'Your change request has been sent.'
            );

            if (ok) {
                setCounterVisible(false);

                setCounterMessage('');
                setCounterPrice('');
                setCounterDuration('');
                setCounterDate('');
                setCounterTime('');
                setCounterConditions('');
            }

        },
        [
            counterConditions,
            counterDate,
            counterDuration,
            counterMessage,
            counterPrice,
            counterTime,
            perform,
            quoteId,
        ]
    );


    /*
     * Loading
     */

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator
                    size="large"
                    color={AppColors.primary}
                />
            </View>
        );
    }


    /*
     * Not found
     */

    if (!quote) {
        return (
            <View style={styles.centerWithPadding}>

                <AppText style={styles.errorText}>
                    {error || 'Quote not found.'}
                </AppText>

                <AppButton
                    title="Try Again"
                    onPress={() => loadQuote()}
                    style={styles.retryButton}
                />

            </View>
        );
    }


    return (
        <>
            <ScrollView
                style={styles.container}
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >
                {error ? (
                    <View style={styles.errorBox}>
                        <AppText style={styles.errorText}>
                            {error}
                        </AppText>
                    </View>
                ) : null}


                {/* Summary */}

                <View style={styles.summaryCard}>

                    <View style={styles.summaryTop}>

                        <View
                            style={
                                styles.summaryTitleWrap
                            }
                        >
                            <AppText
                                variant="bold"
                                style={styles.heading}
                            >
                                {quote.name}
                            </AppText>

                            <AppText
                                style={styles.service}
                            >
                                {quote?.service?.name
                                    || 'Cleaning Service'}
                            </AppText>
                        </View>


                        <View
                            style={[
                                styles.statusBadge,
                                {
                                    backgroundColor:
                                    status.bg,
                                },
                            ]}
                        >
                            <AppText
                                style={[
                                    styles.statusText,
                                    {
                                        color:
                                        status.fg,
                                    },
                                ]}
                            >
                                {quote
                                        ?.last_action
                                        ?.label
                                    || 'In progress'}
                            </AppText>
                        </View>

                    </View>

                    <Term
                        icon="calendar"
                        text={
                            `Requested ${
                                formatDateTime(
                                    quote.created_at
                                )
                            }`
                        }
                    />
                    <Term
                        icon="map-pin"
                        text={
                            `${quote.address}`
                            + (
                                quote.apartment_number
                                    ? `, Unit ${quote.apartment_number}`
                                    : ''
                            )
                            + (
                                quote.postcode
                                    ? `, ${quote.postcode}`
                                    : ''
                            )
                        }
                    />
                    <Term
                        icon="clipboard"
                        text={quote.note}
                    />
                </View>


                {/* Last proposal */}

                {lastProposal?.price !== null && lastProposal?.price !== undefined ? (
                    <View style={styles.lastProposalCard}>
                        <View style={styles.lastProposalHeader}>
                            <View style={styles.lastProposalIcon}>
                                <Feather
                                    name="file-text"
                                    size={18}
                                    color={AppColors.green}
                                />
                            </View>
                            <View style={{flex: 1}}>
                                <AppText variant="bold"
                                         style={styles.lastProposalTitle}
                                >
                                    Last Provided Quote
                                </AppText>

                                <AppText style={styles.lastProposalSubtitle}
                                >
                                    Latest proposed service details
                                </AppText>
                            </View>
                        </View>
                        <View style={styles.lastProposalTerms}>
                            {money(lastProposal.price) ? (
                                <Term
                                    icon="dollar-sign"
                                    text={money(lastProposal.price)}
                                />
                            ) : null}

                            {durationText(lastProposal.duration_minutes) ? (
                                <Term
                                    icon="clock"
                                    text={durationText(lastProposal.duration_minutes)}
                                />
                            ) : null}

                            {lastProposal?.scheduled_display ? (
                                <Term
                                    icon="calendar"
                                    text={lastProposal.scheduled_display}
                                />

                            ) : null}

                            {lastProposal?.conditions ? (
                                <Term
                                    icon="check-square"
                                    text={lastProposal.conditions}
                                />

                            ) : null}

                        </View>

                    </View>

                ) : null}
                {/* Original request */}

                <View style={styles.section}>
                    {Array.isArray(quote.media)
                    && quote.media.length ? (

                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={
                                false
                            }
                            style={
                                styles.requestMediaRow
                            }
                        >
                            {quote.media.map(
                                (media) => (
                                    <Image
                                        key={media.id}
                                        source={{
                                            uri:
                                            media.url,
                                        }}
                                        style={
                                            styles.requestMedia
                                        }
                                    />
                                )
                            )}
                        </ScrollView>

                    ) : null}

                </View>


                {/* History */}

                <View style={styles.section}>

                    <AppText
                        variant="bold"
                        style={styles.sectionTitle}
                    >
                        Quote History
                    </AppText>


                    {
                        Array.isArray(quote.messages) && quote.messages.length ? (
                            quote.messages.map(
                                (message) => (
                                    <TimelineItem
                                        key={message.id}
                                        item={message}
                                    />
                                )
                            )

                        ) : (

                            <View
                                style={
                                    styles.waitingBox
                                }
                            >
                                <Feather
                                    name="clock"
                                    size={20}
                                    color={
                                        AppColors.medGray
                                    }
                                />

                                <AppText
                                    style={
                                        styles.waitingText
                                    }
                                >
                                    Property Hero is
                                    reviewing your request.
                                    The quote will appear
                                    here when it is ready.
                                </AppText>
                            </View>

                        )}

                </View>


                {/* Quote actions */}

                {quote?.permissions?.can_respond ? (

                    <View
                        style={styles.actionSection}
                    >

                        <AppButton
                            title="Request Changes"
                            backgroundColor={
                                AppColors.second
                            }
                            style={styles.requestBtn}
                            onPress={() =>
                                setCounterVisible(
                                    true
                                )
                            }
                            disabled={actionLoading}
                        />


                        <View
                            style={styles.actionRow}
                        >

                            <AppButton
                                title="Reject"
                                fullWidth={false}
                                backgroundColor={
                                    AppColors.red
                                }
                                style={
                                    styles.halfButton
                                }
                                onPress={() =>
                                    setRejectVisible(
                                        true
                                    )
                                }
                                disabled={
                                    actionLoading
                                }
                            />


                            <AppButton
                                title="Accept Quote"
                                fullWidth={false}
                                backgroundColor={
                                    AppColors.green
                                }
                                style={
                                    styles.halfButton
                                }
                                onPress={() =>
                                    setAcceptVisible(
                                        true
                                    )
                                }
                                disabled={
                                    actionLoading
                                }
                            />

                        </View>

                    </View>

                ) : null}


                {/* Cancel request */}

                {quote?.permissions?.can_cancel ? (

                    <AppButton
                        title="Cancel Quote Request"
                        onPress={() =>
                            setCancelVisible(true)
                        }
                        disabled={actionLoading}
                        style={styles.cancelButton}
                    />

                ) : null}

            </ScrollView>


            {/* =========================================
                ACCEPT CONFIRMATION
            ========================================= */}

            <ConfirmationModal
                visible={acceptVisible}
                title="Accept this quote?"
                description="You're about to accept Property Hero's latest offer. Once accepted, our team can proceed with finalising your booking."
                icon="check"
                iconColor={AppColors.green}
                confirmText="Accept"
                confirmColor={AppColors.green}
                loading={actionLoading}
                onCancel={() =>
                    setAcceptVisible(false)
                }
                onConfirm={accept}
            />


            {/* =========================================
                CANCEL CONFIRMATION
            ========================================= */}

            <ConfirmationModal
                visible={cancelVisible}
                title="Cancel quote request?"
                description="Are you sure you want to cancel this quote request? Property Hero will stop processing this request."
                icon="x"
                iconColor={AppColors.red}
                confirmText="Cancel"
                confirmColor={AppColors.red}
                loading={actionLoading}
                onCancel={() =>
                    setCancelVisible(false)
                }
                onConfirm={cancel}
            />


            {/* =========================================
                REQUEST CHANGES
            ========================================= */}

            <Modal
                visible={counterVisible}
                transparent
                animationType="slide"
                statusBarTranslucent
                onRequestClose={() =>
                    setCounterVisible(false)
                }
            >

                <KeyboardAvoidingView
                    style={styles.keyboardModal}
                    behavior={
                        Platform.OS === 'ios'
                            ? 'padding'
                            : 'height'
                    }
                    keyboardVerticalOffset={
                        Platform.OS === 'ios'
                            ? vs(40)
                            : 0
                    }
                >

                    <View
                        style={styles.modalBackdrop}
                    >

                        <View
                            style={styles.modalCard}
                        >

                            <ModalHeader
                                title="Request Changes"
                                onClose={() =>
                                    setCounterVisible(
                                        false
                                    )
                                }
                            />


                            <ScrollView
                                showsVerticalScrollIndicator={
                                    false
                                }
                                keyboardShouldPersistTaps={
                                    'handled'
                                }
                                keyboardDismissMode={
                                    'interactive'
                                }
                                contentContainerStyle={
                                    styles.modalScrollContent
                                }
                            >

                                <AppText
                                    style={
                                        styles.modalHint
                                    }
                                >
                                    Explain what you
                                    would like changed
                                    in the current offer.
                                </AppText>


                                <Field
                                    label="Message *"
                                    value={
                                        counterMessage
                                    }
                                    onChangeText={
                                        setCounterMessage
                                    }
                                    placeholder="What would you like changed?"
                                    multiline
                                />


                                <AppButton
                                    title="Send Request"
                                    onPress={
                                        submitCounter
                                    }
                                    loading={
                                        actionLoading
                                    }
                                    style={
                                        styles.modalSubmit
                                    }
                                />

                            </ScrollView>

                        </View>

                    </View>

                </KeyboardAvoidingView>

            </Modal>


            {/* =========================================
                REJECT QUOTE
            ========================================= */}

            <Modal
                visible={rejectVisible}
                transparent
                animationType="slide"
                statusBarTranslucent
                onRequestClose={() =>
                    setRejectVisible(false)
                }
            >

                <KeyboardAvoidingView
                    style={styles.keyboardModal}
                    behavior={
                        Platform.OS === 'ios'
                            ? 'padding'
                            : 'height'
                    }
                    keyboardVerticalOffset={
                        Platform.OS === 'ios'
                            ? vs(40)
                            : 0
                    }
                >

                    <View
                        style={styles.modalBackdrop}
                    >

                        <View
                            style={
                                styles.modalCardSmall
                            }
                        >

                            <ModalHeader
                                title="Reject Quote"
                                onClose={() =>
                                    setRejectVisible(
                                        false
                                    )
                                }
                            />


                            <ScrollView
                                showsVerticalScrollIndicator={
                                    false
                                }
                                keyboardShouldPersistTaps={
                                    'handled'
                                }
                                keyboardDismissMode={
                                    'interactive'
                                }
                                contentContainerStyle={
                                    styles.modalScrollContent
                                }
                            >

                                <AppText
                                    style={
                                        styles.modalHint
                                    }
                                >
                                    You can optionally
                                    tell Property Hero
                                    why you're rejecting
                                    this quote.
                                </AppText>


                                <Field
                                    label="Reason"
                                    value={
                                        rejectReason
                                    }
                                    onChangeText={
                                        setRejectReason
                                    }
                                    placeholder="Optional"
                                    multiline
                                />


                                <AppButton
                                    title="Reject Quote"
                                    backgroundColor={
                                        AppColors.red
                                    }
                                    onPress={
                                        submitReject
                                    }
                                    loading={
                                        actionLoading
                                    }
                                    style={
                                        styles.modalSubmit
                                    }
                                />

                            </ScrollView>

                        </View>

                    </View>

                </KeyboardAvoidingView>

            </Modal>

        </>
    );
};


/*
 * Reusable confirmation modal
 */

const ConfirmationModal = ({
                               visible,
                               title,
                               description,
                               icon,
                               iconColor,
                               confirmText,
                               confirmColor,
                               loading,
                               onCancel,
                               onConfirm,
                           }) => {

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={
                loading
                    ? undefined
                    : onCancel
            }
        >

            <View
                style={
                    styles.confirmBackdrop
                }
            >

                <View
                    style={
                        styles.confirmCard
                    }
                >



                    <AppText
                        variant="bold"
                        style={
                            styles.confirmTitle
                        }
                    >
                        {title}
                    </AppText>


                    <AppText
                        style={
                            styles.confirmDescription
                        }
                    >
                        {description}
                    </AppText>


                    <View
                        style={
                            styles.confirmActions
                        }
                    >

                        <AppButton
                            title="Go Back"
                            fullWidth={false}
                            outline
                            backgroundColor={
                                AppColors.second
                            }
                            style={
                                styles.confirmButton
                            }
                            onPress={onCancel}
                            disabled={loading}
                        />


                        <AppButton
                            title={confirmText}
                            fullWidth={false}
                            backgroundColor={
                                confirmColor
                            }
                            style={
                                styles.confirmButton
                            }
                            onPress={onConfirm}
                            loading={loading}
                            disabled={loading}
                        />

                    </View>

                </View>

            </View>

        </Modal>
    );
};


/*
 * Modal header
 */

const ModalHeader = ({
                         title,
                         onClose,
                     }) => (
    <View style={styles.modalHeader}>

        <AppText
            variant="bold"
            style={styles.modalTitle}
        >
            {title}
        </AppText>

        <TouchableOpacity
            onPress={onClose}
            style={styles.closeButton}
        >
            <Feather
                name="x"
                size={22}
                color={AppColors.second}
            />
        </TouchableOpacity>

    </View>
);


/*
 * Form field
 */

const Field = ({
                   label,
                   multiline = false,
                   ...props
               }) => (
    <View style={styles.field}>

        <AppText
            variant="bold"
            style={styles.fieldLabel}
        >
            {label}
        </AppText>

        <AppTextInput
            {...props}
            multiline={multiline}
            textAlignVertical={
                multiline
                    ? 'top'
                    : 'center'
            }
            style={
                multiline
                    ? styles.multilineInput
                    : null
            }
        />

    </View>
);


export default CustomerQuoteDetails;


const styles = StyleSheet.create({

    container: {
        flex: 1,
        backgroundColor: AppColors.white,
    },

    content: {
        paddingHorizontal:
        sharedPaddingHorizontal,

        paddingTop:
        sharedPaddingTop,

        paddingBottom:
            sharedPaddingBottom
            + vs(18),
    },


    /*
     * Generic
     */

    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor:
        AppColors.white,
    },

    centerWithPadding: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: s(24),
        backgroundColor:
        AppColors.white,
    },

    retryButton: {
        marginTop: vs(14),
        maxWidth: s(180),
    },


    /*
     * Error
     */

    errorBox: {
        backgroundColor:
            `${AppColors.red}10`,

        padding: s(10),
        borderRadius: s(10),
        marginBottom: vs(12),
    },

    errorText: {
        fontSize: s(12),
        color: AppColors.red,
        textAlign: 'center',
    },


    /*
     * Summary
     */

    summaryCard: {
        borderWidth: 1,
        borderColor:
        AppColors.blueGray,
        borderRadius: s(14),
        padding: s(14),
        marginBottom: vs(4),
    },

    summaryTop: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: s(3),
        marginBottom: vs(6),
    },

    summaryTitleWrap: {
        flex: 1,
    },

    heading: {
        fontSize: s(20),
        color: AppColors.second,
    },

    service: {
        fontSize: s(13),
        color: AppColors.medGray,
        marginTop: vs(3),
    },

    statusBadge: {
        paddingHorizontal: s(9),
        paddingVertical: vs(5),
        borderRadius: s(13),
        maxWidth: '48%',
    },

    statusText: {
        fontSize: s(10),
        textAlign: 'center',
    },


    /*
     * Terms
     */

    termRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: s(4),
        marginTop: vs(2)
    },
    termIcon: {
        marginTop:s(2)
    },

    termText: {
        flex: 1,
        fontSize: s(12),
        color: AppColors.darkGray,
    },


    /*
     * Sections
     */

    section: {
        marginBottom: vs(8),
    },

    sectionTitle: {
        fontSize: s(16),
        color: AppColors.second,
        marginBottom: vs(8),
    },

    requestText: {
        fontSize: s(13),
        color: AppColors.darkGray,
        lineHeight: vs(20),
    },

    requestMediaRow: {
        marginTop: vs(10),
    },

    requestMedia: {
        width: s(105),
        height: s(105),
        borderRadius: s(10),
        marginRight: s(9),
        backgroundColor:
        AppColors.lightGray,
    },


    /*
     * Timeline
     */

    timelineItem: {
        borderRadius: s(10),
        padding: s(10),
        marginBottom: vs(10),
        borderWidth: 1,
    },

    customerTimeline: {
        borderColor: `${AppColors.blue}45`,
        backgroundColor: `${AppColors.blue}08`,
    },
    adminTimeline: {
        borderColor: `${AppColors.primary}35`,
        backgroundColor: `${AppColors.primary}06`,
    },

    timelineHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: s(8),
    },

    timelineTitle: {
        fontSize: s(13),
        color: AppColors.second,
    },

    timelineDate: {
        fontSize: s(10),
        color: AppColors.medGray,
    },

    timelineType: {
        fontSize: s(9),
        color: AppColors.primary,
        marginTop: vs(5),
    },

    timelineMessage: {
        marginTop: vs(8),
    },

    termsBox: {
        marginTop: vs(6),
    },

    messageMediaRow: {
        marginTop: vs(9),
    },

    messageMedia: {
        width: s(82),
        height: s(82),
        borderRadius: s(8),
        marginRight: s(8),
    },


    /*
     * Waiting
     */

    waitingBox: {
        flexDirection: 'row',
        gap: s(10),
        padding: s(14),
        borderRadius: s(12),
        backgroundColor:
        AppColors.lightGray,
    },

    waitingText: {
        flex: 1,
        fontSize: s(12),
        color: AppColors.medGray,
    },


    /*
     * Actions
     */

    actionSection: {
        gap: vs(10),
        marginTop: vs(4),
    },

    actionRow: {
        flexDirection: 'row',
        gap: s(10),
    },
    requestBtn:{
        borderRadius: s(6)
    },
    halfButton: {
        flex: 1,
    },

    cancelButton: {
        marginTop: vs(14),
        borderRadius: s(4),
        backgroundColor: AppColors.red,
    },


    /*
     * Form modals
     */

    keyboardModal: {
        flex: 1,
    },

    modalBackdrop: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor:
            `${AppColors.black}66`,
    },

    modalCard: {
        maxHeight: '80%',
        backgroundColor:
        AppColors.lightGray,

        borderTopLeftRadius: s(24),
        borderTopRightRadius: s(24),

        padding: s(18),
    },

    modalCardSmall: {
        maxHeight: '70%',

        backgroundColor:
        AppColors.lightGray,

        borderTopLeftRadius: s(24),
        borderTopRightRadius: s(24),

        padding: s(18),
    },

    modalScrollContent: {
        paddingBottom:
            sharedPaddingBottom
            + vs(40),
    },

    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: vs(8),
    },

    modalTitle: {
        flex: 1,
        fontSize: s(18),
        color: AppColors.second,
    },

    closeButton: {
        padding: s(6),
    },

    modalHint: {
        fontSize: s(12),
        color: AppColors.medGray,
        marginBottom: vs(12),
    },

    field: {
        marginBottom: vs(4),
    },

    fieldLabel: {
        fontSize: s(12),
        color: AppColors.second,
        marginBottom: vs(5),
    },

    multilineInput: {
        height: vs(90),
        borderRadius: s(14),
        paddingTop: vs(10),
    },

    modalSubmit: {
        marginTop: vs(8),
        marginBottom:
        sharedPaddingBottom,
    },


    /*
     * Pretty confirmation modal
     */

    confirmBackdrop: {
        flex: 1,

        justifyContent: 'center',
        alignItems: 'center',

        paddingHorizontal: s(22),

        backgroundColor:
            `${AppColors.black}70`,
    },

    confirmCard: {
        width: '100%',
        maxWidth: s(360),

        backgroundColor:
        AppColors.white,

        borderRadius: s(22),

        paddingHorizontal: s(20),
        paddingTop: vs(24),
        paddingBottom: vs(20),

        alignItems: 'center',

        shadowColor:
        AppColors.black,

        shadowOffset: {
            width: 0,
            height: 5,
        },

        shadowOpacity: 0.18,
        shadowRadius: 12,

        elevation: 10,
    },

    confirmClose: {
        position: 'absolute',

        top: s(10),
        right: s(10),

        width: s(34),
        height: s(34),

        borderRadius: s(17),

        alignItems: 'center',
        justifyContent: 'center',

        backgroundColor:
        AppColors.lightGray,
    },

    confirmIconWrap: {
        width: s(62),
        height: s(62),

        borderRadius: s(31),

        alignItems: 'center',
        justifyContent: 'center',

        marginBottom: vs(15),
    },

    confirmTitle: {
        fontSize: s(19),
        color: AppColors.second,
        textAlign: 'center',
    },

    confirmDescription: {
        fontSize: s(12.5),
        lineHeight: vs(19),

        color: AppColors.medGray,
        textAlign: 'center',

        marginTop: vs(8),
        marginBottom: vs(20),

        paddingHorizontal: s(4),
    },

    confirmActions: {
        width: '100%',

        flexDirection: 'row',
        gap: s(10),
    },

    confirmButton: {
        flex: 1,
    },
    /*
 * Last proposal
 */

    lastProposalCard: {
        borderWidth: 1,
        borderColor:
            `${AppColors.green}45`,

        borderLeftWidth: s(4),
        borderLeftColor:
        AppColors.green,

        borderRadius: s(14),

        padding: s(14),

        marginTop: vs(8),
        marginBottom: vs(8),

        backgroundColor:
            `${AppColors.green}08`,
    },

    lastProposalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(9),
        marginBottom: vs(8),
    },

    lastProposalIcon: {
        width: s(34),
        height: s(34),

        borderRadius: s(17),

        alignItems: 'center',
        justifyContent: 'center',

        backgroundColor:
            `${AppColors.green}18`,
    },

    lastProposalTitle: {
        fontSize: s(15),
        color: AppColors.second,
    },

    lastProposalSubtitle: {
        fontSize: s(10.5),
        color: AppColors.medGray,
        marginTop: vs(1),
    },

    lastProposalTerms: {
        marginTop: vs(2),
    },

});