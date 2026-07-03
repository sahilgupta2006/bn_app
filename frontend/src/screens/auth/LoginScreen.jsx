import React, { useState } from 'react';
import { 
  View, Text, TextInput, TouchableOpacity, StyleSheet, 
  Platform, ActivityIndicator, Alert, FlatList, KeyboardAvoidingView 
} from 'react-native';
import auth from '@react-native-firebase/auth';
import { authService } from '../../api/authService';
import { useAuth } from "../../context/AuthContext";
import PhoneInput from '../../components/PhoneInput';

import AppText from '../../components/AppText';

import PhoneIcon from "../../components/icons/PhoneIcon";
import LockIcon from "../../components/icons/LockIcon";
import { useTranslation } from "react-i18next";

export default function LoginScreen({ route, navigation }) {
  const { role } = route.params;
  const { login, signInWithGoogle } = useAuth();
  const { t } = useTranslation();

  const [phoneNumber, setPhoneNumber] = useState('');
  const [code, setCode] = useState('');
  const [confirm, setConfirm] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loginMethod, setLoginMethod] = useState('phone');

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

  async function handleGoogleLogin() {
    setLoading(true);

    try {
      // 1. Google Auth via Context
      const userCredential = await signInWithGoogle();
      
      // 2. Force token refresh
      await userCredential.user.getIdToken(true);

      // 3. Try backend login
      const data = await authService.login();

      if (data.roles?.includes(role)) {
        await login(role);
      } else {
        Alert.alert(
          "Account not found",
          "No account exists for this Google account. Would you like to create a new account?",
          [
            { text: t('cancel'), style: "cancel" },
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
          "No account exists for this Google account. Would you like to create a new account?",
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
      
      if (err.message !== 'Sign in was cancelled or failed.') {
        Alert.alert("Login Failed", err.error || err.message || "Something went wrong");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView 
      style={{ flex: 1 }} 
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <FlatList
        style={styles.container}
      data={[]}
      contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}
      ListHeaderComponent={
        <View style={styles.inner}>
          <View style={styles.header}>
            {confirm ? (
              <PhoneIcon />
            ) : (
              <LockIcon />
            )}
            <AppText style={styles.title}>
              {loginMethod === 'email' 
                ? 'Welcome' 
                : (!confirm ? t('verification') : t('enter_code'))}
            </AppText>
            <AppText style={styles.subtitle}>
              {loginMethod === 'email'
                ? t('signin_google_desc')
                : (!confirm 
                    ? (role === 'owner' ? t('entering_owner') : t('entering_doctor'))
                    : `${t('code_sent_to')} ${phoneNumber}`)}
            </AppText>
          </View>

          {!confirm && (
            <View style={styles.toggleContainer}>
              <TouchableOpacity 
                style={[styles.toggleBtn, loginMethod === 'phone' && styles.toggleBtnActive]}
                onPress={() => setLoginMethod('phone')}
              >
                <AppText style={[styles.toggleText, loginMethod === 'phone' && styles.toggleTextActive]}>
                  {t('phone_number')}
                </AppText>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.toggleBtn, loginMethod === 'email' && styles.toggleBtnActive]}
                onPress={() => setLoginMethod('email')}
              >
                <AppText style={[styles.toggleText, loginMethod === 'email' && styles.toggleTextActive]}>
                  {t('email')}
                </AppText>
              </TouchableOpacity>
            </View>
          )}

          {loginMethod === 'phone' ? (
            <>
              <View style={styles.inputCard}>
                <AppText style={styles.label}>{!confirm ? t('phone_number') : t('otp_code')}</AppText>
                {!confirm ? (
                  <PhoneInput 
                    value={phoneNumber} 
                    onChangeFormattedText={setPhoneNumber} 
                  />
                ) : (
                  <TextInput 
                    style={styles.input} 
                    placeholder="123456" 
                    value={code}
                    placeholderTextColor="#A0A5AB"
                    keyboardType="number-pad"
                    onChangeText={setCode}
                    autoFocus={true}
                  />
                )}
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
            </>
          ) : (
            <View style={styles.emailContainer}>
              <TouchableOpacity style={styles.googleBtn} onPress={handleGoogleLogin}>
                <AppText style={styles.googleBtnText}>{t('signin_google')}</AppText>
              </TouchableOpacity>
            </View>
          )}
        </View>
      }
    />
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
  secondaryBtn: { marginTop: 20, alignItems: "center", marginBottom: 400 },
  secondaryBtnText: { color: "#6C727A", fontWeight: "600" },
  toggleContainer: { flexDirection: 'row', backgroundColor: '#E2E8F0', borderRadius: 12, padding: 4, marginBottom: 25 },
  toggleBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
  toggleBtnActive: { backgroundColor: '#FFF', elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 5 },
  toggleText: { fontSize: 14, fontWeight: '600', color: '#6C727A' },
  toggleTextActive: { color: '#1A1C1E' },
  emailContainer: { alignItems: 'center', marginTop: 10, marginBottom: 400 },
  googleBtn: { backgroundColor: '#FFF', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 18, borderRadius: 16, elevation: 4, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, width: '100%', borderWidth: 1, borderColor: '#E2E8F0' },
  googleBtnText: { fontSize: 18, fontWeight: '700', color: '#1A1C1E' }
});