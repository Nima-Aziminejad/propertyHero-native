import React, {
    useCallback,
    useRef,
    useState,
} from 'react';

import {
    TouchableOpacity,
} from 'react-native';

import {Feather} from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import {s} from 'react-native-size-matters';
import {showMessage} from 'react-native-flash-message';
import {providerApi} from "../../api";
import {AppActionSheet} from '../modals';
import AppText from '../texts/AppText';
import {AppColors} from '../../styles/colors';
import {styles} from '../../styles/bookingDetailsStyles';

const JobMediaActions = ({
                             media = [],
                             jobId,
                             onUploaded,
                             onReviewMedia,
}) => {
    const [visible, setVisible] = useState(false);
    const [uploading, setUploading] = useState(false);
    const uploadingRef = useRef(false);
    const showErrorMessage = useCallback((message) => {
        showMessage({
            message,
            type: 'danger',
            icon: 'danger',
            duration: 4000,
        });
    }, []);

    const uploadImage = useCallback(
        async (image) => {
            if (uploadingRef.current) {
                return;
            }

            if (!jobId) {
                showErrorMessage(
                    'The job ID is unavailable.'
                );

                return;
            }

            if (!image?.uri) {
                showErrorMessage(
                    'The selected image is unavailable.'
                );

                return;
            }

            uploadingRef.current = true;
            setUploading(true);

            try {
                const uploadResponse =
                    await providerApi.uploadJobMedia({
                        jobId,
                        image,
                        mediaType: 'job',
                    });

                const uploadedMedia =
                    uploadResponse?.data ??
                    uploadResponse;

                if (!uploadedMedia?.id) {
                    throw new Error(
                        'The server did not return the uploaded media.'
                    );
                }

                onUploaded?.(uploadedMedia);

                showMessage({
                    message:
                        'The job image was uploaded successfully.',
                    type: 'success',
                    icon: 'success',
                    duration: 3000,
                });
            } catch (requestError) {
                console.error(
                    'Failed to upload job media:',
                    {
                        message: requestError?.message,
                        status: requestError?.status,
                        code: requestError?.code,
                        data: requestError?.data,
                        cause: requestError?.cause,
                    }
                );

                showErrorMessage(
                    requestError?.data?.message ||
                    requestError?.message ||
                    'Unable to upload this image.'
                );
            } finally {
                uploadingRef.current = false;
                setUploading(false);
            }
        },
        [
            jobId,
            onUploaded,
            showErrorMessage,
        ]
    );

    const pickFromGallery = useCallback(async () => {
        setVisible(false);

        try {
            const permission =
                await ImagePicker
                    .requestMediaLibraryPermissionsAsync();

            if (!permission.granted) {
                showErrorMessage(
                    'Photo library permission is required to choose an image.'
                );

                return;
            }

            const result =
                await ImagePicker
                    .launchImageLibraryAsync({
                        mediaTypes: ['images'],
                        allowsMultipleSelection: false,
                        allowsEditing: false,
                        quality: 0.7,
                    });

            if (result.canceled) {
                return;
            }

            const image = result.assets?.[0];

            if (!image?.uri) {
                showErrorMessage(
                    'The selected image could not be read.'
                );

                return;
            }

            await uploadImage(image);
        } catch (error) {
            console.error(
                'Failed to select image:',
                error
            );

            showErrorMessage(
                'Unable to open the photo library.'
            );
        }
    }, [
        uploadImage,
        showErrorMessage,
    ]);

    const takePhoto = useCallback(async () => {
        setVisible(false);

        try {
            const permission =
                await ImagePicker
                    .requestCameraPermissionsAsync();

            if (!permission.granted) {
                showErrorMessage(
                    'Camera permission is required to take a photo.'
                );

                return;
            }

            const result =
                await ImagePicker
                    .launchCameraAsync({
                        mediaTypes: ['images'],
                        allowsEditing: false,
                        quality: 0.7,
                    });

            if (result.canceled) {
                return;
            }

            const image = result.assets?.[0];

            if (!image?.uri) {
                showErrorMessage(
                    'The captured image could not be read.'
                );

                return;
            }

            await uploadImage(image);
        } catch (error) {
            console.error(
                'Failed to take photo:',
                error
            );

            showErrorMessage(
                'Unable to open the camera.'
            );
        }
    }, [
        uploadImage,
        showErrorMessage,
    ]);

    const reviewMedia =
        useCallback(() => {
            setVisible(false);

            onReviewMedia?.(
                mediaList
            );
        }, [
            mediaList,
            onReviewMedia,
        ]);
    const mediaList = Array.isArray(media) ? media : [];
    const mediaCount = mediaList.length;
    const actions = [
        ...(mediaCount > 0
            ? [{
                title: `Review Media (${mediaCount})`,
                icon: (
                    <Feather
                        name="image"
                        size={22}
                        color={AppColors.primary}
                    />
                ),
                onPress: reviewMedia,
                disabled: uploading,
            }]
            : []),
        {
            title: 'Take Photo',
            icon: (
                <Feather
                    name="camera"
                    size={22}
                    color={AppColors.primary}
                />
            ),
            onPress: takePhoto,
            disabled: uploading,
        },
        {
            title: 'Choose from Gallery',
            icon: (
                <Feather
                    name="upload"
                    size={22}
                    color={AppColors.primary}
                />
            ),
            onPress: pickFromGallery,
            disabled: uploading,
        },
    ];

    return (
        <>
            <TouchableOpacity
                style={styles.mediaButton}
                onPress={() => {
                    if (!uploading) {
                        setVisible(true);
                    }
                }}
                activeOpacity={0.8}
                disabled={uploading}
            >
                <Feather
                    name={
                        uploading
                            ? 'upload-cloud'
                            : 'camera'
                    }
                    size={s(24)}
                    color="#A7ADB3"
                />

                <AppText
                    variant="bold"
                    style={styles.mediaText}
                >
                    {uploading
                        ? 'Uploading...'
                        : 'Job Media'}
                </AppText>
            </TouchableOpacity>

            <AppActionSheet
                visible={visible}
                title="Job Media"
                onClose={() => {
                    if (!uploading) {
                        setVisible(false);
                    }
                }}
                actions={actions}
            />
        </>
    );
};

export default JobMediaActions;