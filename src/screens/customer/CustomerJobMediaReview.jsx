import React, {useCallback, useState} from 'react';
import {
    Dimensions,
    FlatList,
    Image,
    Modal,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';
import {customerApi} from '../../api';
import {useActiveScreenEffect} from '../../hooks/useActiveScreenEffect';
import {Feather} from '@expo/vector-icons';
import {s} from 'react-native-size-matters';
import AppText from '../../components/texts/AppText';
import {AppColors} from '../../styles/colors';

const {width: SCREEN_WIDTH} = Dimensions.get('window');
const COLUMNS = 3;
const GAP = s(6);
const THUMB_SIZE = (SCREEN_WIDTH - s(15) * 2 - GAP * (COLUMNS - 1)) / COLUMNS;

const formatDate = (isoString) => {
    if (!isoString) {
        return '';
    }

    const date = new Date(isoString);

    return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

const CustomerJobMediaReview = ({route, navigation}) => {
    const jobId = route.params?.jobId;
    const [media, setMedia] = useState(route.params?.media ?? []);
    useActiveScreenEffect(useCallback(() => {
        if (!jobId) return;
        const controller = new AbortController();
        (async () => {
            try {
                const result = await customerApi.job({jobId, signal: controller.signal});
                const items = (result?.job ?? result)?.media;
                if (!controller.signal.aborted && Array.isArray(items)) {
                    setMedia(items.filter(item => item.url && String(item.mime_type || '').toLowerCase().startsWith('image/')));
                    setActiveIndex(null);
                }
            } catch (error) {
                // Keep the existing gallery if the refresh fails.
                if (!controller.signal.aborted && [401, 403, 404].includes(error.status)) {
                    setMedia([]);
                    setActiveIndex(null);
                }
            }
        })();
        return () => controller.abort();
    }, [jobId]));
    const [activeIndex, setActiveIndex] = useState(null);

    const openViewer = (index) => {
        setActiveIndex(index);
    };

    const closeViewer = () => {
        setActiveIndex(null);
    };

    const renderThumb = ({item, index}) => (
        <TouchableOpacity
            style={styles.thumbWrapper}
            activeOpacity={0.85}
            onPress={() => openViewer(index)}
        >
            <Image
                source={{uri: item.url}}
                style={styles.thumb}
                resizeMode="cover"
            />
        </TouchableOpacity>
    );

    const activeItem =
        activeIndex !== null ? media[activeIndex] : null;

    return (
        <View style={styles.container}>


            {media.length === 0 ? (
                <View style={styles.emptyState}>
                    <Feather
                        name="image"
                        size={32}
                        color="#A7ADB3"
                    />
                    <AppText style={styles.emptyText}>
                        No photos uploaded yet.
                    </AppText>
                </View>
            ) : (
                <FlatList
                    data={media}
                    keyExtractor={(item) => String(item.id)}
                    renderItem={renderThumb}
                    numColumns={COLUMNS}
                    columnWrapperStyle={styles.row}
                    contentContainerStyle={styles.grid}
                    showsVerticalScrollIndicator={false}
                />
            )}

            <Modal
                visible={activeIndex !== null}
                transparent={false}
                animationType="fade"
                onRequestClose={closeViewer}
            >
                <View style={styles.viewerContainer}>
                    <TouchableOpacity
                        style={styles.closeButton}
                        onPress={closeViewer}
                        hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}
                    >
                        <Feather
                            name="x"
                            size={26}
                            color={AppColors.white}
                        />
                    </TouchableOpacity>

                    {activeItem && (
                        <>
                            <Image
                                source={{uri: activeItem.url}}
                                style={styles.fullImage}
                                resizeMode="contain"
                            />

                            <View style={styles.caption}>
                                <AppText
                                    variant="medium"
                                    style={styles.captionName}
                                    numberOfLines={1}
                                >
                                    {activeItem.original_name}
                                </AppText>
                                <AppText style={styles.captionDate}>
                                    {formatDate(activeItem.created_at)}
                                </AppText>
                            </View>
                        </>
                    )}

                    {activeIndex !== null && activeIndex > 0 && (
                        <TouchableOpacity
                            style={[styles.navButton, styles.navButtonLeft]}
                            onPress={() => setActiveIndex(activeIndex - 1)}
                            hitSlop={{top: 20, bottom: 20, left: 20, right: 20}}
                        >
                            <Feather
                                name="chevron-left"
                                size={28}
                                color={AppColors.white}
                            />
                        </TouchableOpacity>
                    )}

                    {activeIndex !== null && activeIndex < media.length - 1 && (
                        <TouchableOpacity
                            style={[styles.navButton, styles.navButtonRight]}
                            onPress={() => setActiveIndex(activeIndex + 1)}
                            hitSlop={{top: 20, bottom: 20, left: 20, right: 20}}
                        >
                            <Feather
                                name="chevron-right"
                                size={28}
                                color={AppColors.white}
                            />
                        </TouchableOpacity>
                    )}
                </View>
            </Modal>
        </View>
    );
};

export default CustomerJobMediaReview;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: AppColors.white,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: s(15),
        paddingVertical: s(14),
        borderBottomWidth: 1,
        borderBottomColor: '#EEEEEE',
    },
    backButton: {
        paddingRight: s(10),
    },
    headerTitle: {
        flex: 1,
        fontSize: s(16),
        color: AppColors.second,
    },
    headerCount: {
        fontSize: s(13),
        color: '#A7ADB3',
    },
    grid: {
        padding: s(15),
    },
    row: {
        gap: GAP,
        marginBottom: GAP,
    },
    thumbWrapper: {
        width: THUMB_SIZE,
        height: THUMB_SIZE,
        borderRadius: s(8),
        overflow: 'hidden',
        backgroundColor: '#F1F1F1',
    },
    thumb: {
        width: '100%',
        height: '100%',
    },
    emptyState: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: s(8),
    },
    emptyText: {
        fontSize: s(14),
        color: '#A7ADB3',
    },
    viewerContainer: {
        flex: 1,
        backgroundColor: '#000',
        alignItems: 'center',
        justifyContent: 'center',
    },
    closeButton: {
        position: 'absolute',
        top: s(50),
        right: s(20),
        zIndex: 10,
    },
    fullImage: {
        width: SCREEN_WIDTH,
        height: '75%',
    },
    caption: {
        position: 'absolute',
        bottom: s(40),
        left: s(20),
        right: s(20),
        alignItems: 'center',
    },
    captionName: {
        color: AppColors.white,
        fontSize: s(14),
    },
    captionDate: {
        color: '#CCCCCC',
        fontSize: s(12),
        marginTop: s(2),
    },
    navButton: {
        position: 'absolute',
        top: '45%',
        padding: s(8),
    },
    navButtonLeft: {
        left: s(10),
    },
    navButtonRight: {
        right: s(10),
    },
});