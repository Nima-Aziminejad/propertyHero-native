import React, {
    useCallback,
    useMemo,
    useState,
} from 'react';
import {
    ActivityIndicator,
    Image,
    Keyboard,
    Platform,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {useNavigation} from '@react-navigation/native';
import {s} from 'react-native-size-matters';
import {showMessage} from 'react-native-flash-message';

import {customerApi} from '../../api';
import AppText from '../../components/texts/AppText';
import AppButton from '../../components/buttons/AppButton';
import {AppColors} from '../../styles/colors';
import {
    sharedPaddingBottom,
    sharedPaddingHorizontal,
    sharedPaddingTop,
} from '../../styles/sharedStyles';

const JobComment = ({route}) => {
    const navigation = useNavigation();
    const jobId = route?.params?.jobId;
    const provider = route?.params?.provider ?? null;
    const existingReview = route?.params?.existingReview ?? null;

    const [rating, setRating] = useState(Number(existingReview?.rating) || 0);
    const [comment, setComment] = useState(existingReview?.comment || '');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);

    const providerIsTeam = useMemo(() => (
        String(provider?.type || '').toLowerCase().includes('team')
    ), [provider]);

    const providerLabel = provider?.name || (providerIsTeam ? 'your cleaning team' : 'your cleaner');

    const handleSubmit = useCallback(async () => {
        Keyboard.dismiss();
        if (!jobId) {
            setError('Job ID is missing.');
            return;
        }
        if (!provider?.id || !provider?.type) {
            setError('Service provider information is missing.');
            return;
        }

        if (rating < 1 || rating > 5) {
            setError('Please select a star rating.');
            return;
        }

        setSubmitting(true);
        setError(null);

        try {
            await customerApi.submitJobComment({
                jobId,
                providerType: provider?.type,
                providerId: provider?.id,
                rating,
                comment,
            });

            showMessage({
                message: 'Thank you for your review.',
                type: 'success',
            });

            navigation.goBack();
        } catch (requestError) {
            const message = requestError?.message || 'Unable to submit your review.';
            setError(message);

            showMessage({
                message,
                type: 'danger',
            });
        } finally {
            setSubmitting(false);
        }
    }, [jobId,provider, rating, comment, navigation]);

    return (
        <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.container}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={
                Platform.OS === 'ios' ? 'interactive' : 'on-drag'
            }
            automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
            showsVerticalScrollIndicator={false}
        >
            <View style={styles.providerCard}>
                {provider?.photo ? (
                    <Image
                        source={{uri: provider.photo}}
                        style={styles.avatar}
                    />
                ) : (
                    <View style={styles.avatarFallback}>
                        <Ionicons
                            name={providerIsTeam ? 'people-outline' : 'person-outline'}
                            size={30}
                            color={AppColors.second}
                        />
                    </View>
                )}

                <View style={styles.providerTextWrap}>
                    <AppText variant="bold" style={styles.title}>
                        How was your service?
                    </AppText>

                    <AppText variant="medium" style={styles.subtitle}>
                        Rate your experience with {providerLabel}.
                    </AppText>
                </View>
            </View>

            <View style={styles.ratingBox}>
                <AppText variant="bold" style={styles.ratingTitle}>
                    Your rating
                </AppText>

                <View style={styles.starsRow}>
                    {[1, 2, 3, 4, 5].map((value) => (
                        <TouchableOpacity
                            key={value}
                            onPress={() => {
                                setRating(value);
                                setError(null);
                            }}
                            activeOpacity={0.7}
                            style={styles.starButton}
                        >
                            <Ionicons
                                name={value <= rating ? 'star' : 'star-outline'}
                                size={36}
                                color="#E3A600"
                            />
                        </TouchableOpacity>
                    ))}
                </View>

                <AppText variant="medium" style={styles.ratingHint}>
                    {rating > 0 ? `${rating} out of 5` : 'Tap a star to rate the service'}
                </AppText>
            </View>

            <View style={styles.commentBox}>
                <AppText variant="bold" style={styles.commentTitle}>
                    Comment
                </AppText>

                <TextInput
                    value={comment}
                    onChangeText={setComment}
                    placeholder="Tell us about your experience..."
                    placeholderTextColor={AppColors.medGray}
                    multiline
                    maxLength={1000}
                    textAlignVertical="top"
                    style={styles.commentInput}
                    editable={!submitting}
                />

                <AppText variant="medium" style={styles.characterCount}>
                    {comment.length}/1000
                </AppText>
            </View>

            {error ? (
                <AppText variant="medium" style={styles.errorText}>
                    {error}
                </AppText>
            ) : null}

            <View style={styles.footer}>
                {submitting ? (
                    <ActivityIndicator size="small" color={AppColors.primary} />
                ) : null}

                <AppButton
                    title={submitting ? 'Submitting...' : 'Submit Review'}
                    onPress={handleSubmit}
                    disabled={submitting}
                />
            </View>
        </ScrollView>
    );
};

export default JobComment;

const styles = StyleSheet.create({
    scrollView: {
        flex: 1,
        backgroundColor: AppColors.white,
    },
    container: {
        flexGrow: 1,
        paddingHorizontal: sharedPaddingHorizontal,
        paddingTop: sharedPaddingTop,
        paddingBottom: sharedPaddingBottom,
        backgroundColor: AppColors.white,
        gap: s(16),
    },
    providerCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(12),
        padding: s(12),
        borderRadius: s(12),
        backgroundColor: AppColors.lightGray,
    },
    avatar: {
        width: s(58),
        height: s(58),
        borderRadius: s(29),
        backgroundColor: AppColors.blueGray,
    },
    avatarFallback: {
        width: s(58),
        height: s(58),
        borderRadius: s(29),
        backgroundColor: AppColors.blueGray,
        alignItems: 'center',
        justifyContent: 'center',
    },
    providerTextWrap: {
        flex: 1,
    },
    title: {
        fontSize: s(16),
        color: AppColors.second,
    },
    subtitle: {
        marginTop: s(4),
        fontSize: s(12),
        lineHeight: s(17),
        color: AppColors.medGray,
    },
    ratingBox: {
        alignItems: 'center',
        paddingVertical: s(16),
        borderRadius: s(12),
        backgroundColor: AppColors.lightGray,
    },
    ratingTitle: {
        fontSize: s(14),
        color: AppColors.second,
    },
    starsRow: {
        flexDirection: 'row',
        marginTop: s(10),
    },
    starButton: {
        paddingHorizontal: s(3),
    },
    ratingHint: {
        marginTop: s(7),
        fontSize: s(11),
        color: AppColors.medGray,
    },
    commentBox: {
        gap: s(7),
    },
    commentTitle: {
        fontSize: s(14),
        color: AppColors.second,
    },
    commentInput: {
        minHeight: s(130),
        paddingHorizontal: s(12),
        paddingVertical: s(10),
        borderWidth: 1,
        borderColor: AppColors.border,
        borderRadius: s(10),
        color: AppColors.black,
        backgroundColor: AppColors.white,
        fontSize: s(13),
    },
    characterCount: {
        textAlign: 'right',
        fontSize: s(10),
        color: AppColors.medGray,
    },
    errorText: {
        fontSize: s(12),
        color: AppColors.red,
        textAlign: 'center',
    },
    footer: {
        marginTop: 'auto',
        gap: s(8),
    },
});
