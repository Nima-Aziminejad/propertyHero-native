import React from 'react';
import {Header, getHeaderTitle} from '@react-navigation/elements';
import {AppColors} from '../styles/colors';

/**
 * The same JS header layout for Drawer screens and native-stack menu roots.
 * iOS native-stack headers use different built-in horizontal insets; using
 * one renderer gives both header types the same menu-icon left position.
 */
export default function MenuScreenHeader({options, route, back}) {
    return (
        <Header
            {...options}
            back={back}
            title={getHeaderTitle(options, route.name)}
            headerTitleAlign="center"
            headerStyle={[{backgroundColor: AppColors.lightGray}, options.headerStyle]}
        />
    );
}