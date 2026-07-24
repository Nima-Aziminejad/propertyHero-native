import React from 'react'
import {View, StyleSheet, Text} from 'react-native'
import {sharedPaddingHorizontal, sharedPaddingTop} from "../../styles/sharedStyles";

const BillingOverview = () => {
    return (
        <View style={styles.container}>
            <Text>BillingOverview</Text>
        </View>
    )
}

export default BillingOverview

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: sharedPaddingHorizontal,
        paddingTop: sharedPaddingTop,
    },
})