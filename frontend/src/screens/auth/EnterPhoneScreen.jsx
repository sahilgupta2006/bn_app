import { StyleSheet, Text, View, Alert, KeyboardAvoidingView, TextInput , ScrollView,
TouchableOpacity } from 'react-native';
import { useEffect, useState } from 'react';
import auth from '@react-native-firebase/auth';
import { useAuth } from '../../context/AuthContext';

import AppText from '../../components/AppText';
import { useTranslation } from 'react-i18next';

import { ActivityIndicator } from "react-native";

export default function EnterPhoneScreen({navigation}) {
  const [numberEntered, setNumberEntered] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [confirm, setConfirmation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [signupMethod, setSignupMethod] = useState('phone');
  const { t } = useTranslation();
  const { signInWithGoogle } = useAuth();

  const handleGoogleSignup = async () => {
    try {
      setLoading(true);
      await signInWithGoogle();
      setLoading(false);
      navigation.navigate("Signup");
    } catch (error) {
      setLoading(false);
    }
  };

  const handleNumberEntered = async () => {
    if (numberEntered) handleOtpButton();
    else {
        const formattedNumber = phoneNumber.trim();

        if (!formattedNumber.startsWith("+")) {
            Alert.alert(t('format_error'), t('include_country_code'));
            return;
        }

        if (formattedNumber.length !== 13) {
        Alert.alert(t('invalid_phone_format')
        , t('phone_format_hint'));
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
            Alert.alert(t('phone_verify_failed'), t('please_try_again'));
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
        t('otp_verify_failed'),
        error?.message || t('invalid_otp')
        );

    } 

  };

  return (

    <KeyboardAvoidingView
    style={{ flex: 1 }}
    behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
    <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
    >
        <View style={styles.form}>
        {!confirm && (
          <View style={styles.toggleContainer}>
            <TouchableOpacity 
              style={[styles.segmentBtn, signupMethod === 'phone' && styles.segmentBtnActive]}
              onPress={() => setSignupMethod('phone')}
            >
              <AppText style={[styles.segmentText, signupMethod === 'phone' && styles.segmentTextActive]}>
                Phone Number
              </AppText>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.segmentBtn, signupMethod === 'email' && styles.segmentBtnActive]}
              onPress={() => setSignupMethod('email')}
            >
              <AppText style={[styles.segmentText, signupMethod === 'email' && styles.segmentTextActive]}>
                Email
              </AppText>
            </TouchableOpacity>
          </View>
        )}

        {signupMethod === 'phone' ? (
          <>
        {
            !numberEntered ? 
            <TextInput placeholderTextColor={"gray"} value={phoneNumber} onChangeText={setPhoneNumber} keyboardType="phone-pad" placeholder="+911234567890" style={styles.phoneNumberInput}>
            </TextInput>
            : <TextInput placeholderTextColor={"gray"} value={otpCode} onChangeText={setOtpCode} keyboardType="number-pad" placeholder={t('enter_otp')} style={styles.phoneNumberInput}>
            </TextInput>
        } 
        <TouchableOpacity
            style={styles.buttonStyle}
            onPress={handleNumberEntered}
            disabled={loading}
            >
            {loading ? (
                <ActivityIndicator color="#fff" />
            ) : (
                <AppText style={styles.buttonTextStyle}>
                {!numberEntered ? t('send_otp') : t('enter_details')}
                </AppText>
            )}
            </TouchableOpacity>
          </>
        ) : (
          <View style={styles.emailContainer}>
            <TouchableOpacity style={styles.googleBtn} onPress={handleGoogleSignup}>
              <AppText style={styles.googleBtnText}>Sign up with Google</AppText>
            </TouchableOpacity>
          </View>
        )}
        </View>
    </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: "#ecf0f1",
    paddingTop: 80,   // 👈 pushes content down from top
    },
    form: {
    paddingHorizontal: 20,
    gap: 16,
    },

  phoneNumberInput: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: "#1A1C1E",

    // subtle border
    borderWidth: 1,
    borderColor: "#E2E8F0",

    // Android elevation
    elevation: 2,

    // iOS shadow
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    },

  buttonStyle: {
    padding: 10,
    color: "white",
    backgroundColor: "black",
    justifyContent: 'center',
    borderRadius: 10,
    marginLeft: 10,
    marginRight: 10
  },
  buttonTextStyle: {
    color: "white",
    textAlign: 'center'
  },
  toggleContainer: { flexDirection: 'row', backgroundColor: '#E2E8F0', borderRadius: 12, padding: 4, marginBottom: 25 },
  segmentBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
  segmentBtnActive: { backgroundColor: '#FFF', elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 5 },
  segmentText: { fontSize: 14, fontWeight: '600', color: '#6C727A' },
  segmentTextActive: { color: '#1A1C1E' },
  emailContainer: { alignItems: 'center', marginTop: 10 },
  googleBtn: { backgroundColor: '#FFF', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 18, borderRadius: 16, elevation: 4, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, width: '100%', borderWidth: 1, borderColor: '#E2E8F0' },
  googleBtnText: { fontSize: 18, fontWeight: '700', color: '#1A1C1E' },
});
