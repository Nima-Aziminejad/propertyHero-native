import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppColors } from '../../styles/colors';

const AppSafeView = ({children, style, edges = ['top', 'right', 'bottom', 'left']}) => {
    return (
        <SafeAreaView edges={edges} style={[styles.safeArea]}>
            <View
                style={[styles.container, style]}
            >
                {children}
            </View>
        </SafeAreaView>
    );
};

export default AppSafeView;

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: AppColors.white
    },
    container: {
        flex: 1,
    },
});