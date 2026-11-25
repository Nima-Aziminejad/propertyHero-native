import {StyleSheet} from 'react-native';
import {AppColors} from "./colors";
import {sharedPaddingBottom, sharedPaddingHorizontal, sharedPaddingTop} from "./sharedStyles";
import {s} from "react-native-size-matters";


export const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: AppColors.white,
    },
    box:{
        flexGrow: 1,
        paddingHorizontal: s(14),
        paddingTop: s(8),
        paddingBottom: sharedPaddingBottom + s(50),
        gap: s(0),
        backgroundColor:AppColors.lightGray,
    },
    boxJob:{
        flexGrow: 1,
        paddingHorizontal: s(0),
        paddingTop: s(0),
        paddingBottom: sharedPaddingBottom + s(50),
        gap: s(0),
        backgroundColor:AppColors.lightGray,
    },
    generalPadding:{
        paddingHorizontal: sharedPaddingHorizontal,
        paddingVertical: s(10)
    },
    fistSection:{
        backgroundColor: AppColors.second
    },
    secondSection:{
        paddingHorizontal: s(10),
        paddingVertical: s(10)
    },
    titleOne:{
        color:AppColors.white
    },
    centered: {
        flex: 1,
        padding: s(24),
        alignItems: 'center',
        justifyContent: 'center',
        gap: s(12),
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: s(10),
    },
    headerTextWrap: {
        flex: 1,
    },
    title: {
        fontSize: s(18),
        color: AppColors.second,
    },
    reference: {
        marginTop: s(3),
        fontSize: s(10),
        color: AppColors.lightGray,
    },
    threeRows:{
        flexDirection: 'row',
        alignItems: 'stretch',
        gap: 8,
        marginTop: s(5)
    },
    boxContainer:{
        flex: 1,
        minWidth: s(0),
        backgroundColor: AppColors.white10,
        borderRadius: s(8),
        padding: s(8),
    },
    boxLabel: {
        fontSize: s(11),
        color:AppColors.darkGray
    },
    boxValue:{
        fontSize: s(13),
        color:AppColors.lightGray
    },
    notes: {
        fontSize: s(13),
        lineHeight: s(19),
    },
    errorText: {
        fontSize: s(13),
        color: AppColors.red,
        textAlign: 'center',
    },
    inlineError: {
        fontSize: s(11),
        color: AppColors.red,
    },
    divider:{
        height: 1,
        backgroundColor: '#E1E4E8',
    },
    bottomActions: {
        padding: s(10),
        position: 'absolute',
        bottom: sharedPaddingBottom,
        left:0,
        right: 0,
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(10),
    },

    actionButton: {
        flex: 1,
        borderRadius: s(3),

    },
    actionTextStyle: {
        fontSize: s(15)
    },

    photoButton: {
        height: s(35),
        borderRadius: s(6),
    },

    reviewButton: {
        height: s(35),
        borderRadius: s(6),
    },
    photoTextButton: {
        fontSize: s(13)
    },
    reviewTextButton: {
        fontSize: s(13)
    }
});