
import React, {useCallback, useState} from 'react';
import {
    ActivityIndicator,
    Image,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    TextInput,
    View,
} from 'react-native';
import {File} from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import {showMessage} from 'react-native-flash-message';
import {s, vs} from 'react-native-size-matters';

import {customerApi} from '../../api';
import AppText from '../../components/texts/AppText';
import {AppColors} from '../../styles/colors';

const MAX_PHOTOS = 5;
const MAX_DESCRIPTION = 1000;

const categories = [
    {
        key: 'cleaning_quality',
        label: 'Cleaning quality',
        icon: 'auto-fix',
    },
    {
        key: 'damage',
        label: 'Property damage',
        icon: 'alert-outline',
    },
    {
        key: 'incomplete_service',
        label: 'Incomplete service',
        icon: 'checkbox-marked-outline',
    },
    {
        key: 'other',
        label: 'Other issue',
        icon: 'message-outline',
    },
];

function CategoryCard({item, selected, onPress, disabled}) {
    return (
        <Pressable
            accessibilityRole="radio"
            accessibilityState={{checked: selected, disabled}}
            accessibilityLabel={item.label}
            disabled={disabled}
            onPress={onPress}
            style={({pressed}) => [
                styles.categoryCard,
                selected && styles.categorySelected,
                pressed && styles.pressed,
            ]}
        >
            <View
                style={[
                    styles.categoryIcon,
                    selected && styles.categoryIconSelected,
                ]}
            >
                <MaterialCommunityIcons
                    name={item.icon}
                    size={s(20)}
                    color={
                        selected
                            ? AppColors.white
                            : AppColors.second
                    }
                />
            </View>

            <AppText
                variant="bold"
                style={styles.categoryLabel}
            >
                {item.label}
            </AppText>
        </Pressable>
    );
}

function PhotoItem({photo, onRemove, disabled}) {
    return (
        <View style={styles.photoItem}>
            <Image
                source={{uri: photo.uri}}
                style={styles.photoThumbnail}
                resizeMode="cover"
            />

            <Pressable
                accessibilityRole="button"
                accessibilityLabel="Remove photo"
                disabled={disabled}
                onPress={onRemove}
                style={styles.removePhotoButton}
            >
                <MaterialCommunityIcons
                    name="close"
                    size={s(14)}
                    color={AppColors.white}
                />
            </Pressable>
        </View>
    );
}

export default function CustomerCreateJobTicket({
                                                    route,
                                                    navigation,
                                                }) {
    const jobId = route.params?.jobId;

    const [category, setCategory] = useState('other');
    const [subject, setSubject] = useState('');
    const [message, setMessage] = useState('');
    const [photos, setPhotos] = useState([]);
    const [busy, setBusy] = useState(false);

    const pick = useCallback(async () => {
        if (busy || photos.length >= MAX_PHOTOS) {
            return;
        }

        try {
            const permission =
                await ImagePicker.requestMediaLibraryPermissionsAsync();

            if (!permission.granted) {
                showMessage({
                    message: 'Photo-library permission is required.',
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

            if (!result.canceled) {
                setPhotos(current => {
                    const existing = new Set(
                        current.map(photo => photo.uri)
                    );

                    const selected = (result.assets || [])
                        .filter(photo => {
                            if (!photo.uri || existing.has(photo.uri)) {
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
            }
        } catch (error) {
            showMessage({
                message: 'Unable to select photos.',
                type: 'danger',
            });
        }
    }, [photos.length, busy]);

    const removePhoto = useCallback((index) => {
        setPhotos(current =>
            current.filter((_, i) => i !== index)
        );
    }, []);

    const submit = async () => {
        if (busy) {
            return;
        }

        if (!jobId) {
            showMessage({
                message: 'Job ID is missing.',
                type: 'warning',
            });
            return;
        }

        if (!subject.trim()) {
            showMessage({
                message: 'Please enter a subject.',
                type: 'warning',
            });
            return;
        }

        if (!message.trim()) {
            showMessage({
                message: 'Please describe what happened.',
                type: 'warning',
            });
            return;
        }

        setBusy(true);

        try {
            const form = new FormData();

            form.append('category', category);
            form.append('subject', subject.trim());
            form.append('message', message.trim());

            photos.forEach((photo, index) => {
                const file = new File(photo.uri);

                if (file.exists) {
                    form.append(
                        'photos[]',
                        file,
                        photo.fileName || `issue-${index + 1}.jpg`
                    );
                }
            });

            const ticket =
                await customerApi.createSupportTicket({
                    jobId,
                    formData: form,
                });

            showMessage({
                message: 'Your support ticket has been submitted.',
                type: 'success',
            });

            navigation.replace('CustomerTicketDetails', {
                ticketId: ticket.id,
            });
        } catch (error) {
            showMessage({
                message:
                    error.message ||
                    'Unable to create support ticket.',
                type: 'danger',
            });
        } finally {
            setBusy(false);
        }
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={
                Platform.OS === 'ios'
                    ? 'padding'
                    : undefined
            }
        >
            <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.content}
            >
                {/* Issue category */}
                <View style={styles.sectionCard}>
                    <AppText
                        variant="bold"
                        style={styles.sectionTitle}
                    >
                        What happened?
                    </AppText>

                    <View style={styles.categoryGrid}>
                        {categories.map((item) => (
                            <CategoryCard
                                key={item.key}
                                item={item}
                                selected={category === item.key}
                                disabled={busy}
                                onPress={() => setCategory(item.key)}
                            />
                        ))}
                    </View>
                </View>

                {/* Subject and description */}
                <View style={styles.sectionCard}>
                    <AppText
                        variant="bold"
                        style={styles.fieldLabel}
                    >
                        Subject
                    </AppText>

                    <TextInput
                        style={styles.input}
                        value={subject}
                        onChangeText={setSubject}
                        editable={!busy}
                        maxLength={180}
                        placeholder="e.g. Bathroom wasn't cleaned"
                        placeholderTextColor={AppColors.medGray}
                        returnKeyType="next"
                    />

                    <AppText
                        variant="bold"
                        style={[
                            styles.fieldLabel,
                            styles.descriptionLabel,
                        ]}
                    >
                        Description
                    </AppText>

                    <TextInput
                        style={[
                            styles.input,
                            styles.textArea,
                        ]}
                        value={message}
                        onChangeText={setMessage}
                        editable={!busy}
                        multiline
                        maxLength={MAX_DESCRIPTION}
                        textAlignVertical="top"
                        placeholder={
                            'Tell our team what happened and what you need help with'
                        }
                        placeholderTextColor={AppColors.medGray}
                    />

                    <AppText style={styles.characterCount}>
                        {message.length} / {MAX_DESCRIPTION}
                    </AppText>
                </View>

                {/* Photos */}
                <View style={styles.sectionCard}>
                    <View style={styles.photosHeader}>
                        <AppText
                            variant="bold"
                            style={styles.photosTitle}
                        >
                            Photos
                        </AppText>

                        <AppText style={styles.photosCount}>
                            {photos.length} / {MAX_PHOTOS} · optional
                        </AppText>
                    </View>

                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Attach photos"
                        disabled={busy || photos.length >= MAX_PHOTOS}
                        onPress={pick}
                        style={({pressed}) => [
                            styles.uploadArea,
                            pressed && styles.pressed,
                            photos.length >= MAX_PHOTOS &&
                            styles.uploadDisabled,
                        ]}
                    >
                        <View style={styles.uploadIcon}>
                            <MaterialCommunityIcons
                                name="camera-outline"
                                size={s(22)}
                                color={AppColors.primary}
                            />
                        </View>

                        <View style={styles.uploadTextContainer}>
                            <AppText
                                variant="bold"
                                style={styles.uploadTitle}
                            >
                                {photos.length >= MAX_PHOTOS
                                    ? 'Maximum photos added'
                                    : 'Attach photos'}
                            </AppText>

                            <AppText style={styles.uploadDescription}>
                                Photos help us resolve it faster
                            </AppText>
                        </View>

                        <MaterialCommunityIcons
                            name="chevron-right"
                            size={s(20)}
                            color={AppColors.primary}
                        />
                    </Pressable>

                    {photos.length > 0 && (
                        <View style={styles.photosGrid}>
                            {photos.map((photo, index) => (
                                <PhotoItem
                                    key={`${photo.uri}_${index}`}
                                    photo={photo}
                                    disabled={busy}
                                    onRemove={() => removePhoto(index)}
                                />
                            ))}
                        </View>
                    )}
                </View>

                {/* Privacy notice */}
                <View style={styles.privacyCard}>
                    <MaterialCommunityIcons
                        name="lock-outline"
                        size={s(21)}
                        color={AppColors.second}
                        style={styles.privacyIcon}
                    />

                    <View style={styles.privacyContent}>
                        <AppText
                            variant="bold"
                            style={styles.privacyTitle}
                        >
                            Private to Property Hero
                        </AppText>

                        <AppText style={styles.privacyDescription}>
                            Only Property Hero admins can read this.
                            Your cleaner isn't notified automatically.
                        </AppText>
                    </View>
                </View>

                {/* Submit */}
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Send to Property Hero"
                    accessibilityState={{
                        disabled: busy,
                        busy,
                    }}
                    disabled={busy}
                    onPress={submit}
                    style={({pressed}) => [
                        styles.submitButton,
                        pressed && styles.pressed,
                        busy && styles.submitDisabled,
                    ]}
                >
                    {busy ? (
                        <ActivityIndicator
                            size="small"
                            color={AppColors.white}
                        />
                    ) : (
                        <MaterialCommunityIcons
                            name="send-outline"
                            size={s(20)}
                            color={AppColors.white}
                        />
                    )}

                    <AppText
                        variant="bold"
                        style={styles.submitText}
                    >
                        {busy
                            ? 'Submitting...'
                            : 'Send to Property Hero'}
                    </AppText>
                </Pressable>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: AppColors.background,
    },

    content: {
        paddingHorizontal: s(18),
        paddingTop: vs(10),
        paddingBottom: vs(40),
        gap: vs(8),
    },

    pressed: {
        opacity: 0.75,
    },

    // Main sections
    sectionCard: {
        backgroundColor: AppColors.white,
        borderRadius: s(14),
        padding: s(12),
    },

    sectionTitle: {
        fontSize: s(17),
        color: AppColors.second,
        marginBottom: vs(14),
    },

    // Category selection
    categoryGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        rowGap: vs(10),
    },

    categoryCard: {
        width: '48%',
        minHeight: vs(80),
        borderWidth: 1,
        borderColor: AppColors.blueGray,
        borderRadius: s(10),
        backgroundColor: AppColors.white,
        padding: s(6),
        justifyContent: 'space-between',
    },

    categorySelected: {
        borderWidth: 2,
        borderColor: AppColors.primary,
        backgroundColor: AppColors.primaryLight,
        padding: s(6),
    },

    categoryIcon: {
        height: s(32),
        width: s(32),
        borderRadius: s(6),
        backgroundColor: AppColors.lightGray,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: vs(6),
    },

    categoryIconSelected: {
        backgroundColor: AppColors.primary,
    },

    categoryLabel: {
        fontSize: s(12),
        color: AppColors.second,
    },

    // Input fields
    fieldLabel: {
        fontSize: s(13),
        color: AppColors.black,
        marginBottom: vs(10),
    },

    descriptionLabel: {
        marginTop: vs(19),
    },

    input: {
        backgroundColor: AppColors.background,
        borderWidth: 1,
        borderColor: AppColors.blueGray,
        borderRadius: s(12),
        paddingHorizontal: s(14),
        paddingVertical: vs(13),
        color: AppColors.second,
        fontSize: s(13),
        minHeight: vs(53),
    },

    textArea: {
        height: vs(140),
        paddingTop: vs(14),
        lineHeight: s(21),
    },

    characterCount: {
        textAlign: 'right',
        fontSize: s(10),
        color: AppColors.medGray,
        marginTop: vs(9),
    },

    // Photos section
    photosHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: vs(13),
    },

    photosTitle: {
        fontSize: s(14),
        color: AppColors.black,
    },

    photosCount: {
        fontSize: s(11),
        color: AppColors.darkGray,
    },

    uploadArea: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: AppColors.primary,
        backgroundColor: AppColors.primaryLight,
        borderRadius: s(13),
        padding: s(13),
        minHeight: vs(77),
    },

    uploadDisabled: {
        opacity: 0.65,
    },

    uploadIcon: {
        width: s(45),
        height: s(45),
        borderRadius: s(11),
        backgroundColor: AppColors.white,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: s(13),
    },

    uploadTextContainer: {
        flex: 1,
    },

    uploadTitle: {
        color: AppColors.primary,
        fontSize: s(13),
        marginBottom: vs(3),
    },

    uploadDescription: {
        color: AppColors.darkGray,
        fontSize: s(11),
        lineHeight: s(16),
    },

    // Selected photos
    photosGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: s(10),
        marginTop: vs(14),
    },

    photoItem: {
        width: s(75),
        height: s(75),
        position: 'relative',
    },

    photoThumbnail: {
        width: '100%',
        height: '100%',
        borderRadius: s(10),
    },

    removePhotoButton: {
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

    // Privacy notice
    privacyCard: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        backgroundColor: AppColors.blueGray,
        borderRadius: s(16),
        padding: s(16),
    },

    privacyIcon: {
        marginRight: s(13),
        marginTop: vs(2),
    },

    privacyContent: {
        flex: 1,
    },

    privacyTitle: {
        fontSize: s(12),
        color: AppColors.second,
        marginBottom: vs(5),
    },

    privacyDescription: {
        fontSize: s(11),
        lineHeight: s(18),
        color: AppColors.darkGray,
    },

    // Submit button
    submitButton: {
        backgroundColor: AppColors.primary,
        borderRadius: s(12),
        minHeight: vs(50),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: s(9),
        paddingHorizontal: s(15),
        paddingVertical: vs(12),
    },

    submitDisabled: {
        opacity: 0.65,
    },

    submitText: {
        fontSize: s(13),
        color: AppColors.white,
    },

    bottomHint: {
        textAlign: 'center',
        color: AppColors.darkGray,
        fontSize: s(11),
        lineHeight: s(17),
    },
});
