import React from 'react';
import HomeTemplate from './HomeTemplate';

export default function UnauthorizedScreen() {
    return (
        <HomeTemplate
            title="Access not available"
            subtitle="Your account is valid, but your current role is not enabled for this mobile app."
        />
    );
}
