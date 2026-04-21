import React, { useState } from 'react';
import { 
  View, Text, TextInput, TouchableOpacity, StyleSheet, 
  KeyboardAvoidingView, Platform, ActivityIndicator, Alert 
} from 'react-native';
import auth from '@react-native-firebase/auth';
import { authService } from '../../api/authService';
import { useAuth } from "../../context/AuthContext";

import AppText from '../../components/AppText';

import PhoneIcon from "../../components/icons/PhoneIcon";
import LockIcon from "../../components/icons/LockIcon";
import { useTranslation } from "react-i18next";

export default function LoginScreen({ route, navigation }) {
  const { role } = route.params;
  const { login } = useAuth();
  const { t } = useTranslation();

  const [phoneNumber, setPhoneNumber] = useState('');
  const [code, setCode] = useState('');
  const [confirm, setConfirm] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleSendOTP() {
    if (!phoneNumber.startsWith('+')) {
      return Alert.alert("Format Error", "Please include country code (e.g., +91)");
    }
    setLoading(true);
    try {
      const confirmation = await auth().signInWithPhoneNumber(phoneNumber);
      setConfirm(confirmation);
    } catch (e) {
      Alert.alert("SMS Failed", e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOTP() {
    setLoading(true);

    try {
      // 1. Verify OTP
      const result = await confirm.confirm(code);

      // 2. Force token refresh
      await result.user.getIdToken(true);

      // 3. Try backend login
      const data = await authService.login();

      if (data.roles?.includes(role)) {
        await login(role);
      } else {
        Alert.alert(
          "Account not found",
          "No account exists for this phone number. Would you like to create a new account?",
          [
            { text: "Cancel", style: "cancel" },
            {
              text: t('create_account'),
              onPress: () => navigation.navigate("Signup", { role }),
            },
          ]
        );
      }

    } catch (err) {
      if (err.status === 404 && err.error === "USER_NOT_REGISTERED") {
        Alert.alert(
          "Account not found",
          "No account exists for this phone number. Would you like to create a new account?",
          [
            { text: t('cancel'), style: "cancel" },
            {
              text: t('create_account'),
              onPress: () => navigation.navigate("Signup", { role }),
            },
          ]
        );
        return;
      }

      Alert.alert("Login Failed", err.error || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }



  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      <View style={styles.inner}>
        <View style={styles.header}>
          {confirm ? (
            <PhoneIcon />
          ) : (
            <LockIcon />
          )}
          <AppText style={styles.title}>{!confirm ? t('verification') : t('enter_code')}</AppText>
          <AppText style={styles.subtitle}>
            {!confirm 
              ? (role === 'owner' ? t('entering_owner') : t('entering_doctor'))
              : `${t('code_sent_to')} ${phoneNumber}`}
          </AppText>
        </View>

        <View style={styles.inputCard}>
          <AppText style={styles.label}>{!confirm ? t('phone_number') : t('otp_code')}</AppText>
          <TextInput 
            placeholder={!confirm ? "+91 98765 43210" : "123456"} 
            value={!confirm? phoneNumber : code}
            placeholderTextColor="#A0A5AB"
            keyboardType="phone-pad"
            onChangeText={!confirm ? setPhoneNumber : setCode} 
            style={styles.input}
            autoFocus={true}
          />
        </View>

        <TouchableOpacity 
          onPress={!confirm ? handleSendOTP : handleVerifyOTP} 
          style={[styles.button, loading && styles.buttonDisabled]}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <AppText style={styles.buttonText}>
              {!confirm ? t('send_otp') : t('verify_login')}
            </AppText>
          )}
        </TouchableOpacity>

        {confirm && (
          <TouchableOpacity onPress={() => setConfirm(null)} style={styles.secondaryBtn}>
            <AppText style={styles.secondaryBtnText}>{t('change_number')}</AppText>
          </TouchableOpacity>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F7FA" },
  inner: { flex: 1, paddingHorizontal: 30, justifyContent: "center" },
  header: { marginBottom: 40, alignItems: "center" },
  emoji: { fontSize: 50, marginBottom: 10 },
  title: { fontSize: 28, fontWeight: "800", color: "#1A1C1E" },
  subtitle: { fontSize: 16, color: "#6C727A", marginTop: 8, textAlign: "center" },
  inputCard: { 
    backgroundColor: "#FFF", padding: 18, borderRadius: 16, 
    elevation: 4, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 10,
    marginBottom: 25 
  },
  label: { fontSize: 12, fontWeight: "700", color: "#2196F3", textTransform: "uppercase", marginBottom: 5 },
  input: { fontSize: 20, color: "#1A1C1E", fontWeight: "600" },
  button: { 
    backgroundColor: "black", paddingVertical: 18, borderRadius: 16, 
    alignItems: "center", elevation: 6 
  },
  buttonDisabled: { backgroundColor: "#A0A5AB" },
  buttonText: { color: "#FFF", fontSize: 18, fontWeight: "700" },
  secondaryBtn: { marginTop: 20, alignItems: "center" },
  secondaryBtnText: { color: "#6C727A", fontWeight: "600" }
});