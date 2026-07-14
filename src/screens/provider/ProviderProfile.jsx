import React from 'react';
import {useSelector} from 'react-redux';

import {selectAuthUser} from '../../store/reducers/authSlice';
import AppProfile from '../../components/profile/AppProfile';

const ProviderProfile = () => {
    const user = useSelector(selectAuthUser);

    return (
        <AppProfile
            user={user}
            role="Provider"
        />
    );
};

export default ProviderProfile;