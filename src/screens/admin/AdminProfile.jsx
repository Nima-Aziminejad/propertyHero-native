import React from 'react'
import {StyleSheet} from 'react-native'
import AppProfile from "../../components/profile/AppProfile";
import {useSelector} from "react-redux";
import {selectAuthUser} from "../../store/reducers/authSlice";

const AdminProfile = () => {
    const user = useSelector(selectAuthUser);
    const role = 'Admin'
    return (
        <AppProfile
            user={user}
            role={role}
        />
    )
}

export default AdminProfile

const styles = StyleSheet.create({})