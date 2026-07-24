import {StyleSheet} from 'react-native';
import {s} from 'react-native-size-matters';
import {AppColors} from "./colors";
import {sharedPaddingHorizontal, sharedPaddingTop,} from './sharedStyles';

export const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: AppColors.lightGray,
    },
    scrollContent: {
        paddingTop: sharedPaddingTop,
        paddingBottom: s(90),
    },
    topArea: {
        height: s(54),
        paddingHorizontal: s(10),
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    bookingBadge: {
        backgroundColor: AppColors.white,
        borderRadius: s(6),
        paddingHorizontal: s(4),
        paddingVertical: s(4),
        flexDirection: 'row',
        alignItems: 'center',
    },
    badgeText: {
        fontSize: s(13),
        color: '#5D6870',
    },
    badgeNumber: {
        fontSize: s(13),
        color: AppColors.primary,
        marginLeft: s(3),
    },
    profileImageWrapper: {
        width: s(80),
        height: s(80),
        borderRadius: s(48),
        backgroundColor: '#EAF0F5',
        borderWidth: s(6),
        borderColor: AppColors.white,
        alignItems: 'center',
        justifyContent: 'center',
        alignSelf: 'center',
        marginTop: -s(58),
        zIndex: 2,
        overflow: 'hidden',
    },
    profileImage: {
        width: '100%',
        height: '100%',
        borderRadius: s(40),
    },
    card: {
        backgroundColor: AppColors.white,
        borderTopLeftRadius: s(42),
        borderTopRightRadius: s(42),
        marginTop: -s(40),
        paddingHorizontal: sharedPaddingHorizontal,
        paddingTop: s(42),
        paddingBottom: s(20),
        minHeight: s(700),
    },
    profileBlock: {
        alignItems: 'center',
        marginBottom: s(14),
    },
    customerName: {
        fontSize: s(15),
        color: '#102A43',
        marginBottom: s(12),
    },
    phoneRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(10),
    },
    phoneText: {
        fontSize: s(14),
        color: AppColors.medGray,
    },
    sectionTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: s(16),
    },
    sectionTitle: {
        fontSize: s(16),
        color: AppColors.second,
    },
    sectionInfoIcon: {
        marginLeft: s(8),
    },
    infoRow: {
        flexDirection: 'row',
        marginBottom: s(10),
    },
    infoLabel: {
        width: '40%',
        fontSize: s(16),
        color: AppColors.black,
    },
    infoValueWrapper: {
        flex: 1,
    },
    infoValue: {
        fontSize: s(15),
        color: AppColors.medGray,
        lineHeight: s(20),
    },
    directionButton: {
        backgroundColor: AppColors.third,
        borderRadius: s(6),
        paddingVertical: s(8),
        marginTop: s(5),
        alignItems: 'center',
        justifyContent: 'center',
    },
    directionText: {
        fontSize: s(15),
        color: AppColors.white,
    },
    divider: {
        height: 1,
        backgroundColor: '#E1E4E8',
        marginVertical: s(10),
    },
    buttonCard:{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: s(90),
        backgroundColor: AppColors.white,
        borderTopWidth: 1,
        borderTopColor: '#EEF0F2',
        alignItems: 'center',
        justifyContent: 'space-around',
        paddingBottom: s(36),
        display: "flex",
        flexDirection: "row",
    },
    mediaButton: {
        display: "flex",
        flexDirection: "column",
        alignItems: 'center',
        justifyContent: 'center',

    },
    mediaText: {
        fontSize: s(13),
        color: '#A7ADB3',
    },
    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: AppColors.lightGray,
    },
    loadingText: {
        marginTop: s(12),
        color: AppColors.medGray,
    },
    errorContainer: {
        flex: 1,
        paddingHorizontal: sharedPaddingHorizontal,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: AppColors.lightGray,
        rowGap: s(14),
    },
    errorText: {
        textAlign: 'center',
        color: AppColors.second,
    },
    retryButton: {
        borderRadius: s(6),
        backgroundColor: AppColors.primary,
    },
    fixBox: {
        paddingHorizontal: s(10),
    },
    clockButton: {
        height: s(40),
        borderRadius: s(7),
        alignSelf: 'flex-start',
    },
    clockButtonText: {
        fontSize: s(13),
    },
    finishModal: {
        backgroundColor: AppColors.white,
        borderRadius: s(16),
        paddingHorizontal: s(20),
        paddingVertical: s(22),
        alignItems: 'center',
    },
    finishModalIcon: {
        width: s(62),
        height: s(62),
        borderRadius: s(31),
        backgroundColor: AppColors.lightGray,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: s(14),
    },
    finishModalTitle: {
        fontSize: s(18),
        color: AppColors.second,
        textAlign: 'center',
    },
    finishModalMessage: {
        marginTop: s(9),
        fontSize: s(14),
        lineHeight: s(20),
        color: AppColors.medGray,
        textAlign: 'center',
    },
    finishModalActions: {
        width: '100%',
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: s(10),
        marginTop: s(22),
    },
    finishModalButton: {
        flex: 1,
        height: s(40),
        paddingHorizontal: s(8),
        borderRadius: s(8),
    },
    finishModalButtonText: {
        fontSize: s(13),
    },
    jobActionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(10),
        paddingHorizontal: s(10),
    },

    jobActionButton: {
        flex: 1,
        height: s(40),
        borderRadius: s(7),
    },
    jobPermissionBox: {
        paddingHorizontal: s(12),
        paddingVertical: s(12),
    },

    jobPermissionText: {
        textAlign: 'center',
        color: AppColors.medGray,
    },
});