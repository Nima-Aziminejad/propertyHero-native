import React, {
    useCallback,
    useState,
} from 'react';

import {
    ActivityIndicator,
    FlatList,
    RefreshControl,
    TouchableOpacity,
    View,
} from 'react-native';

import AppText from '../../components/texts/AppText';
import {Feather} from '@expo/vector-icons';
import {s} from 'react-native-size-matters';

import {providerApi} from '../../api';

import BillingFilters from '../../components/billing/BillingFilters';
import BillingBatchCard from '../../components/billing/BillingBatchCard';
import BillingConfirmationModal from '../../components/billing/BillingConfirmationModal';
import BillingEmptyState from '../../components/billing/BillingEmptyState';

import useProviderBillingOverview from '../../hooks/useProviderBillingOverview';

import {
    downloadAndShareBillingPdf,
} from '../../utils/billingFileUtils';

import {
    styles,
} from '../../styles/billingOverviewStyles';

import {
    AppColors,
} from '../../styles/colors';

const BillingOverview = () => {
    const {
        batches,
        filters,
        selectedStatus,
        loading,
        refreshing,
        loadingMore,
        error,
        selectStatus,
        refresh,
        loadMore,
        reload,
        updateBatch,
        setError,
    } = useProviderBillingOverview();

    const [
        confirmationBatch,
        setConfirmationBatch,
    ] = useState(null);

    const [
        confirmingId,
        setConfirmingId,
    ] = useState(null);

    const [
        downloadingId,
        setDownloadingId,
    ] = useState(null);

    const handleConfirm = useCallback(async () => {
        if (!confirmationBatch?.id) {
            return;
        }

        const batchId = confirmationBatch.id;

        try {
            setConfirmingId(batchId);
            setError(null);

            const result =
                await providerApi.confirmBillingBatch({
                    batchId,
                });

            if (result.batch) {
                updateBatch(result.batch);
            }

            setConfirmationBatch(null);

            await reload();
        } catch (confirmationError) {
            setError(
                confirmationError?.message ||
                'Unable to confirm the payment batch.'
            );
        } finally {
            setConfirmingId(null);
        }
    }, [
        confirmationBatch,
        reload,
        setError,
        updateBatch,
    ]);

    const handleDownload = useCallback(
        async (batch) => {
            try {
                setDownloadingId(batch.id);
                setError(null);

                const bytes =
                    await providerApi.downloadBillingBatch({
                        batchId: batch.id,
                    });

                await downloadAndShareBillingPdf({
                    batch,
                    bytes,
                });
            } catch (downloadError) {
                setError(
                    downloadError?.message ||
                    'Unable to download the PDF.'
                );

                console.log(downloadError);
            } finally {
                setDownloadingId(null);
            }
        },
        [setError]
    );

    const renderBatch = useCallback(
        ({item}) => (
            <BillingBatchCard
                batch={item}
                confirming={
                    String(confirmingId) ===
                    String(item.id)
                }
                downloading={
                    String(downloadingId) ===
                    String(item.id)
                }
                onConfirm={() =>
                    setConfirmationBatch(item)
                }
                onDownload={() =>
                    void handleDownload(item)
                }
            />
        ),
        [
            confirmingId,
            downloadingId,
            handleDownload,
        ]
    );

    if (
        loading &&
        batches.length === 0
    ) {
        return (
            <View style={styles.container}>
                <View
                    style={styles.loadingContainer}
                >
                    <ActivityIndicator
                        size="large"
                        color={
                            AppColors?.primary ||
                            '#f4511e'
                        }
                    />

                    <AppText
                        style={styles.loadingText}
                    >
                        Loading billing overview...
                    </AppText>
                </View>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <BillingFilters
                filters={filters}
                selectedStatus={selectedStatus}
                onSelect={selectStatus}
            />

            {error ? (
                <View style={styles.errorBanner}>
                    <AppText
                        style={styles.errorText}
                    >
                        {error}
                    </AppText>

                    <TouchableOpacity
                        onPress={() =>
                            setError(null)
                        }
                    >
                        <Feather
                            name="x"
                            size={s(18)}
                            color="#b42318"
                        />
                    </TouchableOpacity>
                </View>
            ) : null}

            <FlatList
                data={batches}
                keyExtractor={(item) =>
                    String(item.id)
                }
                renderItem={renderBatch}
                contentContainerStyle={[
                    styles.listContent,
                    batches.length === 0 &&
                    styles.emptyListContent,
                ]}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={refresh}
                        tintColor={
                            AppColors?.primary ||
                            '#f4511e'
                        }
                    />
                }
                onEndReached={loadMore}
                onEndReachedThreshold={0.3}
                ListEmptyComponent={
                    <BillingEmptyState
                        status={selectedStatus}
                    />
                }
                ListFooterComponent={
                    loadingMore ? (
                        <View
                            style={
                                styles.footerLoader
                            }
                        >
                            <ActivityIndicator
                                color={
                                    AppColors?.primary ||
                                    '#f4511e'
                                }
                            />
                        </View>
                    ) : (
                        <View
                            style={
                                styles.footerSpace
                            }
                        />
                    )
                }
            />

            <BillingConfirmationModal
                visible={Boolean(
                    confirmationBatch
                )}
                batch={confirmationBatch}
                loading={Boolean(confirmingId)}
                onClose={() =>
                    setConfirmationBatch(null)
                }
                onConfirm={() =>
                    void handleConfirm()
                }
            />
        </View>
    );
};

export default BillingOverview;