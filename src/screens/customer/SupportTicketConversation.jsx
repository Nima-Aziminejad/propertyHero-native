import {useActiveScreenEffect} from '../../hooks/useActiveScreenEffect';

import React, {useCallback, useState} from 'react';
import {
    ActivityIndicator,
    Image,
    KeyboardAvoidingView,
    Linking,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    TextInput,
    View,
} from 'react-native';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import {File} from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import {showMessage} from 'react-native-flash-message';
import {s, vs} from 'react-native-size-matters';

import {
    authorizedImageSource,
    customerApi,
    providerApi,
} from '../../api';

import AppText from '../../components/texts/AppText';
import {AppColors} from '../../styles/colors';
import {sharedPaddingBottom} from '../../styles/sharedStyles';

const MAX_PHOTOS = 5;
const MAX_MESSAGE_LENGTH = 10000;

const formatStatus = value =>
    String(value || '').replace(/_/g, ' ');

// --------------------------------------------------
// Attach Photos Button
// --------------------------------------------------

function AttachPhotosButton({
                                count,
                                onPress,
                                disabled,
                            }) {
    const isDisabled = disabled || count >= MAX_PHOTOS;

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Attach photos, ${count} of ${MAX_PHOTOS} selected`}
            accessibilityState={{disabled: isDisabled}}
            disabled={isDisabled}
            onPress={onPress}
            style={({pressed}) => [
                styles.attachButton,
                (pressed || isDisabled) && styles.buttonDisabled,
            ]}
        >
            <View style={styles.attachIcon}>
                <MaterialCommunityIcons
                    name="camera-plus-outline"
                    size={s(21)}
                    color={AppColors.primary}
                />
            </View>

            <AppText
                variant="bold"
                style={styles.attachText}
                numberOfLines={1}
            >
                Attach Photos
            </AppText>

            <View style={styles.photoCount}>
                <AppText style={styles.photoCountText}>
                    {count}/{MAX_PHOTOS}
                </AppText>
            </View>
        </Pressable>
    );
}

// --------------------------------------------------
// Send Message Button
// --------------------------------------------------

function SendMessageButton({
                               onPress,
                               busy,
                               disabled,
                           }) {
    const isDisabled = busy || disabled;

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send message"
            accessibilityState={{
                disabled: isDisabled,
                busy,
            }}
            disabled={isDisabled}
            onPress={onPress}
            style={({pressed}) => [
                styles.sendButton,
                pressed && styles.buttonPressed,
                isDisabled && styles.sendDisabled,
            ]}
        >
            {busy ? (
                <ActivityIndicator
                    size="small"
                    color={AppColors.white}
                />
            ) : (
                <MaterialCommunityIcons
                    name="send"
                    size={s(18)}
                    color={AppColors.white}
                />
            )}

            <AppText
                variant="bold"
                style={styles.sendText}
            >
                {busy ? 'Sending' : 'Send'}
            </AppText>
        </Pressable>
    );
}

// --------------------------------------------------
// Photo Thumbnail
// --------------------------------------------------

function PhotoThumbnail({
                            source,
                            onPress,
                            removable = false,
                        }) {
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={
                removable ? 'Remove photo' : 'View photo'
            }
            onPress={onPress}
            style={styles.photoContainer}
        >
            <Image
                source={source}
                style={styles.thumbnail}
                resizeMode="cover"
            />

            {removable && (
                <View style={styles.removePhotoIcon}>
                    <MaterialCommunityIcons
                        name="close"
                        size={s(13)}
                        color={AppColors.white}
                    />
                </View>
            )}
        </Pressable>
    );
}

// --------------------------------------------------
// Main Conversation Component
// --------------------------------------------------

export default function SupportTicketConversation({
                                                      route,
                                                      mode = 'customer',
                                                  }) {
    const ticketId = route?.params?.ticketId;

    const api = mode === 'provider'
        ? providerApi
        : customerApi;

    const [ticket, setTicket] = useState(null);
    const [busy, setBusy] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [reply, setReply] = useState('');
    const [photos, setPhotos] = useState([]);
    const [preview, setPreview] = useState(null);

    // --------------------------------------------------
    // Load Ticket
    // --------------------------------------------------

    const refresh = useCallback(async () => {
        try {
            const result = await api.supportTicket({
                ticketId,
            });

            setTicket(result);
            setError('');
        } catch (e) {
            setError(
                e.message || 'Unable to load conversation.'
            );
        } finally {
            setLoading(false);
        }
    }, [api, ticketId]);

    useActiveScreenEffect(
        useCallback(() => {
            let active = true;

            const load = async () => {
                setLoading(true);

                try {
                    const result = await api.supportTicket({
                        ticketId,
                    });

                    if (active) {
                        setTicket(result);
                        setError('');
                    }
                } catch (e) {
                    if (active) {
                        setError(
                            e.message ||
                            'Unable to load conversation.'
                        );
                    }
                } finally {
                    if (active) {
                        setLoading(false);
                    }
                }
            };

            void load();

            return () => {
                active = false;
            };
        }, [api, ticketId])
    );

    // --------------------------------------------------
    // Select Photos
    // --------------------------------------------------

    const pick = useCallback(async () => {
        if (busy || photos.length >= MAX_PHOTOS) {
            return;
        }

        try {
            const permission =
                await ImagePicker.requestMediaLibraryPermissionsAsync();

            if (!permission.granted) {
                showMessage({
                    message: 'Photo permission required.',
                    type: 'warning',
                });
                return;
            }

            const result =
                await ImagePicker.launchImageLibraryAsync({
                    mediaTypes: ['images'],
                    allowsMultipleSelection: true,
                    selectionLimit: MAX_PHOTOS - photos.length,
                    quality: 0.8,
                });

            if (result.canceled) {
                return;
            }

            setPhotos(current => {
                const existing = new Set(
                    current.map(photo => photo.uri)
                );

                const selected = (result.assets || [])
                    .filter(photo => {
                        if (
                            !photo.uri ||
                            existing.has(photo.uri)
                        ) {
                            return false;
                        }

                        existing.add(photo.uri);
                        return true;
                    });

                return [
                    ...current,
                    ...selected,
                ].slice(0, MAX_PHOTOS);
            });
        } catch (e) {
            showMessage({
                message:
                    e.message || 'Unable to select photos.',
                type: 'danger',
            });
        }
    }, [busy, photos.length]);

    // --------------------------------------------------
    // Remove Selected Photo
    // --------------------------------------------------

    const removePhoto = useCallback(index => {
        if (busy) {
            return;
        }

        setPhotos(current =>
            current.filter((_, i) => i !== index)
        );
    }, [busy]);

    // --------------------------------------------------
    // Send Message
    // --------------------------------------------------

    const send = async () => {
        if (busy) {
            return;
        }

        if (!reply.trim() && photos.length === 0) {
            return;
        }

        if (!ticketId) {
            showMessage({
                message: 'Ticket ID is missing.',
                type: 'warning',
            });
            return;
        }

        setBusy(true);

        try {
            const form = new FormData();

            form.append('message', reply.trim());

            photos.forEach((photo, index) => {
                const file = new File(photo.uri);

                if (file.exists) {
                    form.append(
                        'photos[]',
                        file,
                        photo.fileName ||
                        `ticket-photo-${index + 1}.jpg`
                    );
                }
            });

            await api.replySupportTicket({
                ticketId,
                formData: form,
            });

            setReply('');
            setPhotos([]);

            await refresh();

            showMessage({
                message: 'Message sent successfully.',
                type: 'success',
            });
        } catch (e) {
            showMessage({
                message:
                    e.message || 'Unable to send reply.',
                type: 'danger',
            });
        } finally {
            setBusy(false);
        }
    };

    // --------------------------------------------------
    // Call Support
    // --------------------------------------------------

    const callSupport = async () => {
        if (!ticket?.support_phone) {
            return;
        }

        const phone = String(ticket.support_phone)
            .replace(/[^+0-9]/g, '');

        if (!phone) {
            return;
        }

        try {
            await Linking.openURL(`tel:${phone}`);
        } catch (e) {
            showMessage({
                message: 'Unable to open phone dialler.',
                type: 'danger',
            });
        }
    };

    // --------------------------------------------------
    // Helpers
    // --------------------------------------------------

    const closed = [
        'closed',
        'resolved',
    ].includes(ticket?.status);

    const canSend =
        reply.trim().length > 0 ||
        photos.length > 0;

    const privacyMessage = mode === 'provider'
        ? 'Your messages are private to Property Hero administrators.'
        : 'Messages are visible only to you and Property Hero administrators.';

    // --------------------------------------------------
    // Render
    // --------------------------------------------------

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={
                Platform.OS === 'ios'
                    ? 'padding'
                    : undefined
            }
        >
            {/* Loading */}
            {loading && !ticket && (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator
                        size="large"
                        color={AppColors.primary}
                    />
                </View>
            )}

            {/* Error */}
            {!!error && (
                <View style={styles.errorContainer}>
                    <MaterialCommunityIcons
                        name="alert-circle-outline"
                        size={s(20)}
                        color={AppColors.red}
                    />

                    <AppText style={styles.error}>
                        {error}
                    </AppText>

                    <Pressable
                        onPress={refresh}
                        accessibilityRole="button"
                    >
                        <AppText
                            variant="bold"
                            style={styles.retryText}
                        >
                            Retry
                        </AppText>
                    </Pressable>
                </View>
            )}

            {ticket && (
                <>
                    {/* Ticket Header */}
                    <View style={styles.header}>
                        <View style={styles.headerTop}>
                            <View style={styles.headerInfo}>
                                <AppText
                                    variant="bold"
                                    style={styles.subject}
                                >
                                    #{ticket.id} · {ticket.subject}
                                </AppText>

                                <AppText style={styles.meta}>
                                    Job #{ticket.service_job_id}
                                </AppText>
                            </View>

                            <View style={[
                                styles.statusBadge,
                                closed && styles.statusClosed,
                            ]}>
                                <AppText
                                    variant="bold"
                                    style={[
                                        styles.statusText,
                                        closed && styles.statusClosedText,
                                    ]}
                                >
                                    {formatStatus(ticket.status)}
                                </AppText>
                            </View>
                        </View>

                        <View style={styles.privacyRow}>
                            <MaterialCommunityIcons
                                name="lock-outline"
                                size={s(16)}
                                color={AppColors.second}
                            />

                            <AppText style={styles.privacyText}>
                                {privacyMessage}
                            </AppText>
                        </View>
                    </View>

                    {/* Conversation */}
                    <ScrollView
                        style={styles.scrollView}
                        contentContainerStyle={styles.wrapper}
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={false}
                    >
                        <View style={styles.messagesContainer}>
                            {(ticket.messages || []).map(msg => (
                                <View
                                    key={msg.id}
                                    style={styles.bubble}
                                >
                                    <View style={styles.messageHeader}>
                                        <View style={styles.senderRow}>
                                            <View style={styles.senderIcon}>
                                                <MaterialCommunityIcons
                                                    name="account-outline"
                                                    size={s(16)}
                                                    color={AppColors.second}
                                                />
                                            </View>

                                            <AppText
                                                variant="bold"
                                                style={styles.sender}
                                            >
                                                {[
                                                        msg.sender?.name,
                                                        msg.sender?.family,
                                                    ].filter(Boolean).join(' ') ||
                                                    'Property Hero'}
                                            </AppText>
                                        </View>

                                        <AppText style={styles.messageDate}>
                                            {msg.created_at
                                                ? new Date(
                                                    msg.created_at
                                                ).toLocaleString('en-AU')
                                                : ''}
                                        </AppText>
                                    </View>

                                    {!!msg.body && (
                                        <AppText style={styles.body}>
                                            {msg.body}
                                        </AppText>
                                    )}

                                    {/* Message Attachments */}
                                    {!!msg.attachments?.length && (
                                        <View style={styles.attachmentRow}>
                                            {msg.attachments.map(
                                                attachment => {
                                                    const source =
                                                        authorizedImageSource(
                                                            `/${mode}/ticket-attachments/${attachment.id}`
                                                        );

                                                    return (
                                                        <PhotoThumbnail
                                                            key={attachment.id}
                                                            source={source}
                                                            onPress={() =>
                                                                setPreview(source)
                                                            }
                                                        />
                                                    );
                                                }
                                            )}
                                        </View>
                                    )}
                                </View>
                            ))}

                            {/* Resolution */}
                            {!!ticket.resolution_summary && (
                                <View style={styles.summary}>
                                    <View style={styles.summaryHeader}>
                                        <MaterialCommunityIcons
                                            name="check-circle-outline"
                                            size={s(19)}
                                            color={AppColors.green}
                                        />

                                        <AppText
                                            variant="bold"
                                            style={styles.summaryTitle}
                                        >
                                            Resolution
                                        </AppText>
                                    </View>

                                    <AppText style={styles.summaryBody}>
                                        {ticket.resolution_summary}
                                    </AppText>
                                </View>
                            )}
                        </View>

                        {/* Closed Ticket */}
                        {closed ? (
                            <View style={styles.closed}>
                                <MaterialCommunityIcons
                                    name="lock-outline"
                                    size={s(20)}
                                    color={AppColors.darkGray}
                                />

                                <AppText style={styles.closedText}>
                                    This ticket is {formatStatus(ticket.status)}.
                                    Contact Property Hero if you need
                                    it reopened.
                                </AppText>
                            </View>
                        ) : (
                            /* Message Composer */
                            <View style={styles.composer}>
                                <View style={styles.composerHeader}>
                                    <MaterialCommunityIcons
                                        name="message-reply-text-outline"
                                        size={s(19)}
                                        color={AppColors.second}
                                    />

                                    <AppText
                                        variant="bold"
                                        style={styles.composerTitle}
                                    >
                                        Reply to Property Hero
                                    </AppText>
                                </View>

                                {/* Selected Photos */}
                                {photos.length > 0 && (
                                    <View style={styles.selectedPhotos}>
                                        {photos.map((photo, index) => (
                                            <PhotoThumbnail
                                                key={`${photo.uri}_${index}`}
                                                source={{uri: photo.uri}}
                                                removable
                                                onPress={() =>
                                                    removePhoto(index)
                                                }
                                            />
                                        ))}
                                    </View>
                                )}

                                {/* Message Text Input */}
                                <TextInput
                                    style={styles.input}
                                    value={reply}
                                    onChangeText={setReply}
                                    multiline
                                    editable={!busy}
                                    textAlignVertical="top"
                                    placeholder="Write a message to Property Hero..."
                                    placeholderTextColor={AppColors.medGray}
                                    maxLength={MAX_MESSAGE_LENGTH}
                                />

                                {/* Action Buttons */}
                                <View style={styles.actions}>
                                    <AttachPhotosButton
                                        count={photos.length}
                                        disabled={busy}
                                        onPress={pick}
                                    />

                                    <SendMessageButton
                                        onPress={send}
                                        busy={busy}
                                        disabled={!canSend}
                                    />
                                </View>
                            </View>
                        )}
                    </ScrollView>
                </>
            )}

            {/* Image Preview */}
            <Modal
                visible={!!preview}
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={() => setPreview(null)}
            >
                <View style={styles.modal}>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Close image preview"
                        onPress={() => setPreview(null)}
                        style={styles.modalClose}
                    >
                        <MaterialCommunityIcons
                            name="close"
                            size={s(25)}
                            color={AppColors.white}
                        />
                    </Pressable>

                    {preview && (
                        <Image
                            source={preview}
                            resizeMode="contain"
                            style={styles.previewImage}
                        />
                    )}

                    <AppText style={styles.modalHint}>
                        Tap X to close
                    </AppText>
                </View>
            </Modal>
        </KeyboardAvoidingView>
    );
}

// --------------------------------------------------
// Styles
// --------------------------------------------------

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: AppColors.background,
    },

    loadingContainer: {
        paddingTop: vs(40),
        alignItems: 'center',
    },

    errorContainer: {
        padding: s(12),
        backgroundColor: AppColors.white,
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(8),
    },

    error: {
        flex: 1,
        color: AppColors.red,
        fontSize: s(12),
    },

    retryText: {
        color: AppColors.primary,
        fontSize: s(12),
    },

    // Header
    header: {
        backgroundColor: AppColors.white,
        padding: s(15),
        borderBottomWidth: 1,
        borderColor: AppColors.blueGray,
    },

    headerTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        gap: s(8),
    },

    headerInfo: {
        flex: 1,
    },

    subject: {
        color: AppColors.second,
        fontSize: s(16),
    },

    meta: {
        color: AppColors.medGray,
        fontSize: s(11),
        marginTop: vs(5),
    },

    statusBadge: {
        backgroundColor: AppColors.primaryLight,
        borderRadius: s(20),
        paddingHorizontal: s(10),
        paddingVertical: vs(5),
    },

    statusText: {
        color: AppColors.primary,
        fontSize: s(10),
        textTransform: 'capitalize',
    },

    statusClosed: {
        backgroundColor: AppColors.lightGray,
    },

    statusClosedText: {
        color: AppColors.darkGray,
    },

    privacyRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        backgroundColor: AppColors.blueGray,
        padding: s(10),
        borderRadius: s(10),
        marginTop: vs(13),
        gap: s(8),
    },

    privacyText: {
        flex: 1,
        color: AppColors.second,
        fontSize: s(11),
        lineHeight: s(17),
    },

    callButton: {
        marginTop: vs(10),
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(7),
        alignSelf: 'flex-start',
        paddingVertical: vs(5),
    },

    callText: {
        color: AppColors.primary,
        fontSize: s(12),
    },

    // Conversation
    scrollView: {
        flex: 1,
    },

    wrapper: {
        paddingBottom: sharedPaddingBottom + s(15),
    },

    messagesContainer: {
        padding: s(10),
    },

    bubble: {
        backgroundColor: AppColors.white,
        borderWidth: 1,
        borderColor: AppColors.blueGray,
        borderRadius: s(14),
        padding: s(10),
        marginBottom: vs(2),
    },

    messageHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: s(4),
    },

    senderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        gap: s(7),
    },

    senderIcon: {
        width: s(27),
        height: s(27),
        borderRadius: s(14),
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: AppColors.lightGray,
    },

    sender: {
        flex: 1,
        fontSize: s(11),
        color: AppColors.second,
    },

    messageDate: {
        fontSize: s(9),
        color: AppColors.medGray,
    },

    body: {
        color: AppColors.black,
        fontSize: s(13),
        lineHeight: s(21),
        marginTop: vs(10),
    },

    // Attachments
    attachmentRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: s(9),
        marginTop: vs(12),
    },

    photoContainer: {
        position: 'relative',
        width: s(78),
        height: s(78),
    },

    thumbnail: {
        width: '100%',
        height: '100%',
        borderRadius: s(10),
        backgroundColor: AppColors.lightGray,
    },

    removePhotoIcon: {
        position: 'absolute',
        top: s(3),
        right: s(3),
        width: s(22),
        height: s(22),
        borderRadius: s(11),
        backgroundColor: AppColors.red,
        alignItems: 'center',
        justifyContent: 'center',
    },

    // Resolution
    summary: {
        backgroundColor: AppColors.white,
        borderRadius: s(13),
        padding: s(10),
        marginTop: vs(5),
        borderLeftWidth: s(3),
        borderLeftColor: AppColors.green,
    },

    summaryHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(8),
        marginBottom: vs(8),
    },

    summaryTitle: {
        color: AppColors.second,
        fontSize: s(13),
    },

    summaryBody: {
        color: AppColors.darkGray,
        fontSize: s(12),
        lineHeight: s(19),
    },

    // Closed Ticket
    closed: {
        marginHorizontal: s(10),
        padding: s(15),
        backgroundColor: AppColors.lightGray,
        borderRadius: s(12),
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: s(10),
    },

    closedText: {
        flex: 1,
        color: AppColors.darkGray,
        fontSize: s(12),
        lineHeight: s(19),
    },

    // Composer
    composer: {
        marginHorizontal: s(10),
        marginBottom: vs(10),
        padding: s(10),
        backgroundColor: AppColors.white,
        borderRadius: s(15),
        borderWidth: 1,
        borderColor: AppColors.blueGray,
    },

    composerHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(8),
        marginBottom: vs(8),
    },

    composerTitle: {
        color: AppColors.second,
        fontSize: s(13),
    },

    selectedPhotos: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: s(9),
        marginBottom: vs(13),
    },

    input: {
        backgroundColor: AppColors.background,
        borderWidth: 1,
        borderColor: AppColors.blueGray,
        borderRadius: s(12),
        paddingHorizontal: s(13),
        paddingVertical: vs(12),
        color: AppColors.second,
        fontSize: s(12),
        lineHeight: s(20),
        minHeight: vs(85),
        maxHeight: vs(150),
    },

    // Action Bar
    actions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(10),
        marginTop: vs(13),
    },

    // Attach Button
    attachButton: {
        flex: 1,
        minHeight: vs(47),
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: AppColors.white,
        borderWidth: 1,
        borderColor: AppColors.blueGray,
        borderRadius: s(12),
        paddingHorizontal: s(9),
        gap: s(7),
    },

    attachIcon: {
        width: s(33),
        height: s(33),
        backgroundColor: AppColors.primaryLight,
        borderRadius: s(10),
        alignItems: 'center',
        justifyContent: 'center',
    },

    attachText: {
        flex: 1,
        color: AppColors.second,
        fontSize: s(11),
    },

    photoCount: {
        backgroundColor: AppColors.lightGray,
        borderRadius: s(15),
        paddingHorizontal: s(7),
        paddingVertical: vs(4),
    },

    photoCountText: {
        color: AppColors.darkGray,
        fontSize: s(10),
    },

    buttonDisabled: {
        opacity: 0.5,
    },

    buttonPressed: {
        opacity: 0.8,
    },

    // Send Button
    sendButton: {
        minWidth: s(103),
        minHeight: vs(47),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: s(8),
        backgroundColor: AppColors.primary,
        borderRadius: s(12),
        paddingHorizontal: s(13),
    },

    sendDisabled: {
        opacity: 0.45,
    },

    sendText: {
        color: AppColors.white,
        fontSize: s(12),
    },

    // Image Preview Modal
    modal: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.92)',
        alignItems: 'center',
        justifyContent: 'center',
    },

    modalClose: {
        position: 'absolute',
        top: vs(50),
        right: s(20),
        zIndex: 2,
        width: s(40),
        height: s(40),
        borderRadius: s(20),
        backgroundColor: AppColors.white10,
        alignItems: 'center',
        justifyContent: 'center',
    },

    previewImage: {
        width: '100%',
        height: '80%',
    },

    modalHint: {
        color: AppColors.white,
        fontSize: s(11),
        marginTop: vs(10),
    },
});
