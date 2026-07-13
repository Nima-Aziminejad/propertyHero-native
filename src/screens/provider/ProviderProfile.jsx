import React from 'react'
import {StyleSheet} from 'react-native'
import {useSelector} from "react-redux";
import {selectAuthUser} from "../../store/reducers/authSlice";
import AppProfile from "../../components/profile/AppProfile";

const ProviderProfile = () => {
    const user = useSelector(selectAuthUser);
    const role = 'Provider'
    return (
        <AppProfile
            user={user}
            role={role}
        />
    )
}

export default ProviderProfile

const styles = StyleSheet.create({

})