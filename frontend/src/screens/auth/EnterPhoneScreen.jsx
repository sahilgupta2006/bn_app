import { StyleSheet, Text, View, Alert, KeyboardAvoidingView, TextInput , ScrollView,
TouchableOpacity, Platform } from 'react-native';
import { useEffect, useState } from 'react';
import auth from '@react-native-firebase/auth';

import { ActivityIndicator } from "react-native";
import { colors } from "../../theme/colors";
import { theme } from "../../theme/theme";
import FadeInView from "../../components/animations/FadeInView";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

export default function EnterPhoneScreen({navigation}) {
  const [numberEntered, setNumberEntered] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [confirm, setConfirmation] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleNumberEntered = async () => {
    if (numberEntered) handleOtpButton();
    else {
        const formattedNumber = phoneNumber.trim();

        if (!formattedNumber.startsWith("+")) {
            Alert.alert("Format Error", "Please include country code (e.g., +91)");
            return;
        }

        if (formattedNumber.length !== 13) {
        Alert.alert("Invalid Phone Number Format"
        , "Phone number format: +911234567890");
        return;
        }

        try {
            setLoading(true);
            const confirmation = await auth().signInWithPhoneNumber(formattedNumber);
            setConfirmation(confirmation);
            setLoading(false);
            setNumberEntered(true);
        } catch (error) {
            setLoading(false);
            Alert.alert("Phone number verification failed", "Please try again");
        }
    }
    
  };

  const handleOtpButton = async () => {
    try {
        const result = await confirm.confirm(otpCode);

        await result.user.getIdToken(true);

        navigation.navigate("Signup");
    } catch (error) {
        setLoading(false);
        Alert.alert(
        "OTP Verification Failed",
        error?.message || "Invalid OTP"
        );

    } 

  };

  return (

    <KeyboardAvoidingView
    style={{ flex: 1, backgroundColor: colors.background }}
    behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
    <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
    >
        <FadeInView delay={100} style={styles.headerContainer}>
             <Icon name="cellphone-check" size={60} color={colors.primary} style={{marginBottom: 10}} />
             <Text style={[theme.fonts.headlineMedium, {color: colors.primary, textAlign: 'center'}]}>
                {numberEntered ? "Verify OTP" : "Login"}
             </Text>
             <Text style={[theme.fonts.bodyMedium, {color: colors.gray, textAlign: 'center', marginTop: 8, maxWidth: '80%'}]}>
                {numberEntered ? `Enter the code sent to ${phoneNumber}` : "Enter your phone number to continue"}
             </Text>
        </FadeInView>

        <FadeInView delay={200} style={styles.form}>
        {
            !numberEntered ? 
            <TextInput 
                placeholderTextColor={colors.gray} 
                value={phoneNumber} 
                onChangeText={setPhoneNumber} 
                keyboardType="phone-pad" 
                placeholder="+91 12345 67890" 
                style={[styles.phoneNumberInput, theme.fonts.bodyLarge]}
            />
            : 
            <TextInput 
                placeholderTextColor={colors.gray} 
                value={otpCode} 
                onChangeText={setOtpCode} 
                keyboardType="number-pad" 
                placeholder="Enter OTP" 
                style={[styles.phoneNumberInput, theme.fonts.bodyLarge]}
            />
        } 
        <TouchableOpacity
            style={styles.buttonStyle}
            onPress={handleNumberEntered}
            disabled={loading}
            activeOpacity={0.8}
            >
            {loading ? (
                <ActivityIndicator color="#fff" />
            ) : (
                <Text style={[styles.buttonTextStyle, theme.fonts.labelLarge]}>
                {!numberEntered ? "Send OTP" : "Verify & Login"}
                </Text>
            )}
            </TouchableOpacity>

        </FadeInView>
    </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: colors.background,
    paddingTop: 60,
    alignItems: 'center',
    },
    headerContainer: {
        alignItems: 'center',
        marginBottom: 40,
        width: '100%',
        paddingHorizontal: 20,
    },
    form: {
    paddingHorizontal: 20,
    gap: 20,
    width: '100%',
    maxWidth: 400,
    },

  phoneNumberInput: {
    backgroundColor: colors.surface,
    borderRadius: theme.roundness,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: colors.textPrimary,

    // subtle border
    borderWidth: 1,
    borderColor: colors.border,

    // Android elevation
    elevation: 2,

    // iOS shadow
    shadowColor: colors.shadow,
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    },

  buttonStyle: {
    paddingVertical: 14,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    borderRadius: theme.roundness,
    elevation: 2,
    marginTop: 10,
  },
  buttonTextStyle: {
    color: colors.white,
    textAlign: 'center',
    fontWeight: 'bold',
  }
});
