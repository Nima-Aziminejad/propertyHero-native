import {StyleSheet} from 'react-native';
import {s, vs} from 'react-native-size-matters';

import {AppColors} from './colors';

const PRIMARY_COLOR =
    AppColors?.primary || '#f4511e';

export const styles = StyleSheet.create({
    container: {
        flex: 1,
    },

    header: {
        minHeight: vs(62),
        paddingHorizontal: s(18),
        backgroundColor: '#ffffff',
        flexDirection: 'row',
        alignItems: 'center',
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#eaecf0',
    },

    headerIcon: {
        width: s(42),
        height: s(42),
        alignItems: 'flex-start',
        justifyContent: 'center',
    },

    headerTitle: {
        flex: 1,
        color: '#08114f',
        fontSize: s(18),
        fontWeight: '700',
        textAlign: 'center',
    },

    headerPlaceholder: {
        width: s(42),
        height: s(42),
    },

    filtersContainer: {
        paddingHorizontal: s(18),
        paddingTop: vs(10),
        paddingBottom: vs(14),
        backgroundColor: '#ffffff',
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(8),
    },

    filterButton: {
        minHeight: vs(32),
        paddingHorizontal: s(15),
        borderWidth: 1,
        borderColor: '#d0d5dd',
        borderRadius: s(8),
        backgroundColor: '#ffffff',
        alignItems: 'center',
        justifyContent: 'center',
    },

    activeFilterButton: {
        borderColor: '#ffd2c3',
        backgroundColor: '#fff0eb',
    },

    filterText: {
        color: '#475467',
        fontSize: s(13),
        fontWeight: '500',
    },

    activeFilterText: {
        color: PRIMARY_COLOR,
        fontWeight: '600',
    },

    errorBanner: {
        marginHorizontal: s(14),
        marginTop: vs(10),
        paddingHorizontal: s(12),
        paddingVertical: vs(11),
        borderWidth: 1,
        borderColor: '#fecdca',
        borderRadius: s(9),
        backgroundColor: '#fef3f2',
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(10),
    },

    errorText: {
        flex: 1,
        color: '#b42318',
        fontSize: s(12),
        lineHeight: vs(18),
    },

    listContent: {
        paddingHorizontal: s(14),
        paddingTop: vs(14),
        paddingBottom: vs(10),
    },

    emptyListContent: {
        flexGrow: 1,
    },

    card: {
        marginBottom: vs(12),
        padding: s(16),
        borderWidth: 1,
        borderColor: '#e1e4e8',
        borderRadius: s(13),
        backgroundColor: '#ffffff',

        shadowColor: '#000000',
        shadowOffset: {
            width: 0,
            height: vs(2),
        },
        shadowOpacity: 0.05,
        shadowRadius: s(5),
        elevation: 2,
    },

    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: s(10),
    },

    invoiceNumber: {
        flex: 1,
        color: '#08114f',
        fontSize: s(16),
        fontWeight: '700',
    },

    statusBadge: {
        minHeight: vs(24),
        paddingHorizontal: s(11),
        borderRadius: s(12),
        alignItems: 'center',
        justifyContent: 'center',
    },

    pendingBadge: {
        backgroundColor: '#ffedcf',
    },

    paidBadge: {
        backgroundColor: '#eaf6d9',
    },

    statusText: {
        fontSize: s(11),
        fontWeight: '600',
    },

    pendingText: {
        color: '#9a4d00',
    },

    paidText: {
        color: '#3f6212',
    },

    periodRow: {
        marginTop: vs(11),
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(7),
    },

    periodText: {
        flex: 1,
        color: '#475467',
        fontSize: s(13),
    },

    amountText: {
        marginTop: vs(7),
        color: '#08114f',
        fontSize: s(20),
        fontWeight: '700',
    },

    confirmationRow: {
        marginTop: vs(8),
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(6),
    },

    confirmationText: {
        flex: 1,
        color: '#4d7c0f',
        fontSize: s(12),
        fontWeight: '500',
    },

    actionsRow: {
        marginTop: vs(15),
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(10),
    },

    downloadButton: {
        flex: 1,
        height: vs(42),
        borderWidth: 1,
        borderColor: '#c8cdd5',
        borderRadius: s(8),
        backgroundColor: '#ffffff',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: s(8),
    },

    downloadText: {
        color: '#08114f',
        fontSize: s(14),
        fontWeight: '600',
    },

    confirmButton: {
        flex: 1,
        height: vs(42),
        borderRadius: s(8),
        backgroundColor: PRIMARY_COLOR,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: s(7),
    },

    confirmText: {
        color: '#ffffff',
        fontSize: s(14),
        fontWeight: '700',
    },

    loadingContainer: {
        flex: 1,
        paddingHorizontal: s(24),
        alignItems: 'center',
        justifyContent: 'center',
    },

    loadingText: {
        marginTop: vs(12),
        color: '#667085',
        fontSize: s(13),
        textAlign: 'center',
    },

    emptyContainer: {
        flex: 1,
        paddingHorizontal: s(30),
        paddingBottom: vs(60),
        alignItems: 'center',
        justifyContent: 'center',
    },

    emptyIcon: {
        width: s(70),
        height: s(70),
        borderRadius: s(35),
        backgroundColor: '#eaecf0',
        alignItems: 'center',
        justifyContent: 'center',
    },

    emptyTitle: {
        marginTop: vs(14),
        color: '#101828',
        fontSize: s(17),
        fontWeight: '700',
        textAlign: 'center',
    },

    emptyMessage: {
        marginTop: vs(6),
        color: '#667085',
        fontSize: s(13),
        lineHeight: vs(20),
        textAlign: 'center',
    },

    footerLoader: {
        paddingVertical: vs(20),
        alignItems: 'center',
        justifyContent: 'center',
    },

    footerSpace: {
        height: vs(20),
    },

    modalOverlay: {
        flex: 1,
        paddingHorizontal: s(24),
        backgroundColor: 'rgba(16, 24, 40, 0.55)',
        alignItems: 'center',
        justifyContent: 'center',
    },

    modalCard: {
        width: '100%',
        maxWidth: s(420),
        padding: s(20),
        borderRadius: s(16),
        backgroundColor: '#ffffff',
        alignItems: 'center',
    },

    modalIcon: {
        width: s(54),
        height: s(54),
        borderRadius: s(27),
        backgroundColor: '#fff0eb',
        alignItems: 'center',
        justifyContent: 'center',
    },

    modalTitle: {
        marginTop: vs(14),
        color: '#101828',
        fontSize: s(18),
        fontWeight: '700',
        textAlign: 'center',
    },

    modalMessage: {
        marginTop: vs(8),
        color: '#667085',
        fontSize: s(13),
        lineHeight: vs(20),
        textAlign: 'center',
    },

    modalActions: {
        width: '100%',
        marginTop: vs(20),
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(10),
    },

    modalCancelButton: {
        flex: 1,
        height: vs(42),
        borderWidth: 1,
        borderColor: '#d0d5dd',
        borderRadius: s(8),
        backgroundColor: '#ffffff',
        alignItems: 'center',
        justifyContent: 'center',
    },

    modalCancelText: {
        color: '#344054',
        fontSize: s(14),
        fontWeight: '600',
    },

    modalConfirmButton: {
        flex: 1,
        height: vs(42),
        borderRadius: s(8),
        backgroundColor: PRIMARY_COLOR,
        alignItems: 'center',
        justifyContent: 'center',
    },

    modalConfirmText: {
        color: '#ffffff',
        fontSize: s(14),
        fontWeight: '700',
    },
});