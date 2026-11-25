import {useActiveScreenEffect} from './useActiveScreenEffect';
import {
    useCallback,
    useRef,
    useState,
} from 'react';


import {providerApi} from '../api';

const PAGE_SIZE = 15;

const DEFAULT_FILTERS = [
    {
        key: 'all',
        label: 'All',
        count: 0,
        is_active: true,
    },
    {
        key: 'pending',
        label: 'Pending',
        count: 0,
        is_active: false,
    },
    {
        key: 'paid',
        label: 'Paid',
        count: 0,
        is_active: false,
    },
];

const DEFAULT_META = {
    current_page: 1,
    last_page: 1,
    per_page: PAGE_SIZE,
    total: 0,
    has_more_pages: false,
};

const useProviderBillingOverview = () => {
    const requestControllerRef =
        useRef(null);

    const [
        selectedStatus,
        setSelectedStatus,
    ] = useState('all');

    const [
        batches,
        setBatches,
    ] = useState([]);

    const [
        filters,
        setFilters,
    ] = useState(DEFAULT_FILTERS);

    const [
        meta,
        setMeta,
    ] = useState(DEFAULT_META);

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        refreshing,
        setRefreshing,
    ] = useState(false);

    const [
        loadingMore,
        setLoadingMore,
    ] = useState(false);

    const [
        error,
        setError,
    ] = useState(null);

    const fetchBillingOverview =
        useCallback(
            async ({
                       status,
                       page = 1,
                       append = false,
                       showLoader = false,
                   }) => {
                requestControllerRef.current
                    ?.abort();

                const controller =
                    new AbortController();

                requestControllerRef.current =
                    controller;

                try {
                    if (showLoader) {
                        setLoading(true);
                    }

                    setError(null);

                    const result =
                        await providerApi
                            .billingOverview({
                                status,
                                page,
                                perPage:
                                PAGE_SIZE,
                                signal:
                                controller
                                    .signal,
                            });

                    setFilters(
                        result.filters.length > 0
                            ? result.filters
                            : DEFAULT_FILTERS
                    );

                    setMeta(result.meta);

                    setBatches(
                        (currentBatches) => {
                            if (!append) {
                                return result.batches;
                            }

                            const currentIds =
                                new Set(
                                    currentBatches.map(
                                        (batch) =>
                                            String(
                                                batch.id
                                            )
                                    )
                                );

                            const additionalBatches =
                                result.batches.filter(
                                    (batch) =>
                                        !currentIds.has(
                                            String(
                                                batch.id
                                            )
                                        )
                                );

                            return [
                                ...currentBatches,
                                ...additionalBatches,
                            ];
                        }
                    );
                } catch (requestError) {
                    if (
                        requestError?.code ===
                        'REQUEST_ABORTED' ||
                        requestError?.name ===
                        'AbortError'
                    ) {
                        return;
                    }

                    setError(
                        requestError?.message ||
                        'Unable to load billing information.'
                    );
                } finally {
                    if (
                        requestControllerRef.current ===
                        controller
                    ) {
                        requestControllerRef.current = null;

                        setLoading(false);
                        setRefreshing(false);
                        setLoadingMore(false);
                    }
                }
            },
            []
        );

    useActiveScreenEffect(
        useCallback(() => {
            void fetchBillingOverview({
                status: selectedStatus,
                page: 1,
                append: false,
                showLoader: true,
            });

            return () => {
                requestControllerRef.current
                    ?.abort();
            };
        }, [
            fetchBillingOverview,
            selectedStatus,
        ])
    );

    const selectStatus =
        useCallback(
            (status) => {
                if (
                    status === selectedStatus
                ) {
                    return;
                }

                setBatches([]);
                setMeta(DEFAULT_META);
                setSelectedStatus(status);
            },
            [selectedStatus]
        );

    const refresh =
        useCallback(() => {
            setRefreshing(true);

            void fetchBillingOverview({
                status: selectedStatus,
                page: 1,
                append: false,
                showLoader: false,
            });
        }, [
            fetchBillingOverview,
            selectedStatus,
        ]);

    const loadMore =
        useCallback(() => {
            if (
                loading ||
                refreshing ||
                loadingMore ||
                !meta.has_more_pages
            ) {
                return;
            }

            setLoadingMore(true);

            void fetchBillingOverview({
                status: selectedStatus,
                page:
                    meta.current_page + 1,
                append: true,
                showLoader: false,
            });
        }, [
            fetchBillingOverview,
            loading,
            loadingMore,
            meta.current_page,
            meta.has_more_pages,
            refreshing,
            selectedStatus,
        ]);

    const updateBatch =
        useCallback(
            (updatedBatch) => {
                if (!updatedBatch?.id) {
                    return;
                }

                setBatches(
                    (currentBatches) =>
                        currentBatches.map(
                            (batch) =>
                                String(batch.id) ===
                                String(
                                    updatedBatch.id
                                )
                                    ? updatedBatch
                                    : batch
                        )
                );
            },
            []
        );

    const reload =
        useCallback(() => {
            return fetchBillingOverview({
                status: selectedStatus,
                page: 1,
                append: false,
                showLoader: false,
            });
        }, [
            fetchBillingOverview,
            selectedStatus,
        ]);

    return {
        batches,
        filters,
        meta,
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
    };
};

export default useProviderBillingOverview;