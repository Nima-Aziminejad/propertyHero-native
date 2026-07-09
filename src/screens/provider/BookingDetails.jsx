import React from 'react'
import {View, StyleSheet, Text} from 'react-native'
import AppSafeView from "../../components/views/AppSafeView";

const BookingDetails = ({ route }) => {
    const { jobId } = route.params;
    return (
        <AppSafeView>
            <Text>dddd {jobId}</Text>
        </AppSafeView>
    )
}

export default BookingDetails

const styles = StyleSheet.create({})