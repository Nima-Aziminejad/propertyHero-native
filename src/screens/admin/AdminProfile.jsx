import React from 'react';
import {useSelector} from 'react-redux';

import {selectAuthUser} from '../../store/reducers/authSlice';
import AppProfile from '../../components/profile/AppProfile';

const AdminProfile = () => {
    const user = useSelector(selectAuthUser);

    return (
        <AppProfile
            user={user}
            role="Admin"
        />
    );
};

export default AdminProfile;