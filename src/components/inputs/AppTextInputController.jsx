import React from 'react';
import { StyleSheet } from 'react-native';
import { Controller } from 'react-hook-form';
import { s, vs } from 'react-native-size-matters';

import AppTextInput from './AppTextInput';
import AppText from '../texts/AppText';
import { AppColors } from '../../styles/colors';

const AppTextInputController = ({
                                    control,
                                    name,
                                    rules,
                                    placeholder,
                                    secureTextEntry = false,
                                    keyboardType = 'default',
                                    style,
                                    editable = true,
                                    ...rest
                                }) => {
    return (
        <Controller
            control={control}
            name={name}
            rules={rules}
            render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
                <>
                    <AppTextInput
                        value={value}
                        onChangeText={onChange}
                        onBlur={onBlur}
                        placeholder={placeholder}
                        secureTextEntry={secureTextEntry}
                        keyboardType={keyboardType}
                        style={style}
                        editable={editable}
                        error={!!error}
                        {...rest}
                    />

                    {error && (
                        <AppText style={styles.textError}>
                            {error.message}
                        </AppText>
                    )}
                </>
            )}
        />
    );
};

export default AppTextInputController;

const styles = StyleSheet.create({
    textError: {
        color: AppColors.red,
        fontSize: s(12),
        textAlign: 'left',
        marginTop: -vs(9),
        marginBottom: vs(5),
        marginLeft: s(12),
    },
});