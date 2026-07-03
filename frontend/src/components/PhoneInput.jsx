import React, { useState, useEffect } from 'react';
import { View, TextInput, StyleSheet } from 'react-native';
import CountryPicker from 'react-native-country-picker-modal';
import { useTranslation } from 'react-i18next';

export default function PhoneInput({ 
  value = "", 
  onChangeFormattedText, 
  placeholder,
  containerStyle,
  inputStyle
}) {
  const { t } = useTranslation();
  const defaultPlaceholder = placeholder || t('phone_placeholder');
  // Parse incoming value to split country code and phone number if possible
  const [countryCode, setCountryCode] = useState('IN');
  const [callingCode, setCallingCode] = useState('91');
  const [phoneNumber, setPhoneNumber] = useState('');

  useEffect(() => {
    if (!value) {
      if (phoneNumber !== '') setPhoneNumber('');
      return;
    }
    
    // If the incoming value exactly matches our current combined state, 
    // this is just the parent echoing our onChangeFormattedText. Do nothing.
    if (value === `+${callingCode}${phoneNumber}`) {
      return;
    }

    // Otherwise, parse the value (e.g. initial load from backend)
    if (value.startsWith(`+${callingCode}`)) {
      setPhoneNumber(value.slice(callingCode.length + 1));
    } else if (value.startsWith('+91')) {
      setCallingCode('91');
      setCountryCode('IN');
      setPhoneNumber(value.slice(3));
    } else {
      setPhoneNumber(value.replace('+', ''));
    }
  }, [value, callingCode, phoneNumber]);

  const onSelect = (country) => {
    setCountryCode(country.cca2);
    setCallingCode(country.callingCode[0]);
    if (onChangeFormattedText) {
      onChangeFormattedText(`+${country.callingCode[0]}${phoneNumber}`);
    }
  };

  const handleTextChange = (text) => {
    // If the user pasted a number that already contains the calling code, strip it
    let cleaned = text.replace(/[^0-9+]/g, '');
    if (cleaned.startsWith(`+${callingCode}`)) {
      cleaned = cleaned.slice(`+${callingCode}`.length);
    }
    
    // Now allow only digits for the actual phone number part
    let digits = cleaned.replace(/[^0-9]/g, '');
    
    // Fallback: If user types the calling code manually (e.g. 919876543210) 
    // and the resulting digits exceed a standard local number length (e.g. 10),
    // strip the calling code to prevent duplicate +9191
    if (digits.length > 10 && digits.startsWith(callingCode)) {
      digits = digits.slice(callingCode.length);
    }
    
    setPhoneNumber(digits);
    if (onChangeFormattedText) {
      onChangeFormattedText(`+${callingCode}${digits}`);
    }
  };

  return (
    <View style={[styles.container, containerStyle]}>
      <View style={styles.countryPickerContainer}>
        <CountryPicker
          countryCode={countryCode}
          withFilter
          withFlag
          withCallingCode
          withCallingCodeButton
          withEmoji
          onSelect={onSelect}
        />
      </View>
      <TextInput
        style={[styles.input, inputStyle]}
        placeholder={defaultPlaceholder}
        placeholderTextColor="#9ca3af"
        keyboardType="phone-pad"
        value={phoneNumber}
        onChangeText={handleTextChange}
        maxLength={15} // Some international numbers might be longer, but usually 10-12
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden', // to maintain border radius
  },
  countryPickerContainer: {
    paddingHorizontal: 12,
    paddingVertical: 14,
    borderRightWidth: 1,
    borderRightColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#1A1C1E',
  },
});
