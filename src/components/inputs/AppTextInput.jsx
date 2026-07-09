import React, { useState } from 'react';
import { StyleSheet, TextInput } from 'react-native';
import { vs, s } from 'react-native-size-matters';
import { AppColors } from '../../styles/colors';
import { AppFonts } from '../../styles/fonts';

const AppTextInput = ({
                          value,
                          onChangeText,
                          placeholder,
                          secureTextEntry = false,
                          keyboardType = 'default',
                          style,
                          error = false,
                          editable = true,
                          ...rest
                      }) => {
    const [isFocused, setIsFocused] = useState(false);

    const borderColor = error
        ? AppColors.red
        : isFocused
            ? AppColors.second
            : AppColors.border;

    return (
        <TextInput
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor={AppColors.medGray}
            secureTextEntry={secureTextEntry}
            keyboardType={keyboardType}
            autoCorrect={false}
            editable={editable}
            style={[
                styles.input,
                {
                    borderColor,
                    backgroundColor: editable ? AppColors.white : AppColors.lightGray,
                },
                style,
            ]}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            {...rest}
        />
    );
};

export default AppTextInput;

const styles = StyleSheet.create({
    input: {
        height: vs(45),
        width: '100%',
        borderRadius: s(25),
        borderWidth: s(1),
        paddingHorizontal: s(15),
        fontSize: s(16),
        fontFamily: AppFonts.Medium,
        color: AppColors.black,
        backgroundColor: AppColors.white,
        marginBottom: vs(10),
    },
});