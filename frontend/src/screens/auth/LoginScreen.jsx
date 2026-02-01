import React, { useState } from 'react';
import { 
  View, Text, TextInput, TouchableOpacity, StyleSheet, 
  KeyboardAvoidingView, Platform, ActivityIndicator, Alert 
} from 'react-native';
import auth from '@react-native-firebase/auth';
import { authService } from '../../api/authService';
import { useAuth } from "../../context/AuthContext";
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../theme/colors';
import { theme } from '../../theme/theme';
import { globalStyles } from '../../theme/styles';
import FadeInView from '../../components/animations/FadeInView';

export default function LoginScreen({ route, navigation }) {
  const { role } = route.params;
  const { login, demoLogin } = useAuth();

  const [phoneNumber, setPhoneNumber] = useState('');
  const [code, setCode] = useState('');
  const [confirm, setConfirm] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleDemoLogin() {
    try {
      setLoading(true);
      await new Promise(r => setTimeout(r, 1000));
      await demoLogin(role);
    } catch (e) {
      Alert.alert("Demo Failed", e.message);
    } finally {
      setLoading(false);
    }
  }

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
      const result = await confirm.confirm(code);
      await result.user.getIdToken(true);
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
              text: "Create Account",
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
            { text: "Cancel", style: "cancel" },
            {
              text: "Create Account",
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
      style={globalStyles.container}
    >
      <FadeInView style={styles.inner} duration={800}>
        <View style={styles.header}>
          <Icon name="cellphone-message" size={64} color={colors.primary} style={{marginBottom: 16}} />
          <Text style={[styles.title, theme.fonts.headlineMedium, {color: colors.textPrimary}]}>
            {role === 'owner' ? 'Farmer Login' : 'Doctor Login'}
          </Text>
          <Text style={[styles.subtitle, theme.fonts.bodyMedium, {color: colors.gray}]}>
            Enter your mobile number to continue
          </Text>
        </View>

        {!confirm ? (
          <>
            <View style={styles.inputContainer}>
              <Icon name="phone" size={20} color={colors.gray} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, theme.fonts.bodyLarge]}
                placeholder="+91 9876543210"
                placeholderTextColor={colors.gray}
                keyboardType="phone-pad"
                value={phoneNumber}
                onChangeText={setPhoneNumber}
              />
            </View>

            <TouchableOpacity 
              style={[styles.button, { backgroundColor: colors.primary, borderRadius: theme.roundness }]} 
              onPress={handleSendOTP}
              disabled={loading}
            >
              {loading ? <ActivityIndicator color={colors.white} /> : (
                <Text style={[styles.buttonText, theme.fonts.labelLarge]}>Send OTP</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity onPress={handleDemoLogin} style={{marginTop: 20}}>
              <Text style={{color: colors.secondary, textAlign: 'center', ...theme.fonts.labelMedium}}>
                Use Demo Account
              </Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <View style={styles.inputContainer}>
              <Icon name="lock-outline" size={20} color={colors.gray} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, theme.fonts.bodyLarge]}
                placeholder="Enter 6-digit OTP"
                placeholderTextColor={colors.gray}
                keyboardType="number-pad"
                value={code}
                onChangeText={setCode}
              />
            </View>

            <TouchableOpacity 
              style={[styles.button, { backgroundColor: colors.primary, borderRadius: theme.roundness }]} 
              onPress={handleVerifyOTP}
              disabled={loading}
            >
              {loading ? <ActivityIndicator color={colors.white} /> : (
                <Text style={[styles.buttonText, theme.fonts.labelLarge]}>Verify OTP</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setConfirm(null)} style={{marginTop: 20}}>
              <Text style={{color: colors.error, textAlign: 'center', ...theme.fonts.labelMedium}}>
                Wrong Number? Go Back
              </Text>
            </TouchableOpacity>
          </>
        )}
      </FadeInView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  inner: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    marginBottom: 8,
  },
  subtitle: {
    textAlign: 'center',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginBottom: 24,
    paddingHorizontal: 8,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    height: 50,
    color: colors.textPrimary,
  },
  button: {
    paddingVertical: 14,
    alignItems: 'center',
    shadowColor: colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  buttonText: {
    color: colors.white,
    textTransform: 'uppercase',
  },
});
