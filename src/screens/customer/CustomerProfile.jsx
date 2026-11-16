import React from 'react'
import {useSelector} from 'react-redux';

import {selectAuthUser} from '../../store/reducers/authSlice';
import AppProfile from '../../components/profile/AppProfile';

const CustomerProfile = () => {
    const user = useSelector(selectAuthUser);

    return (
        <AppProfile
            user={user}
            role="Customer"
        />
    );
}

export default CustomerProfile