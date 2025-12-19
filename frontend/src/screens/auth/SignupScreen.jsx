import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { authService } from "../../api/authService";
import { useAuth } from "../../context/AuthContext";
 
export default function SignupScreen({ route }) {
  const { role } = route.params;
  const { login } = useAuth();

  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    full_name: "",
    dob: "",
    sex: "M",
    aadhar: "",
    village: "",
  });

  // 🔒 SAFE fallback location (Allahabad / demo-safe)
  const DEMO_LOCATION = {
    lat: 25.4358,
    lng: 81.8463,
  };

  const handleSignup = async () => {
    if (!form.full_name || !form.aadhar || !form.dob) {
      return Alert.alert("Error", "Please fill all required fields");
    }

    if (role === "owner" && !form.village) {
      return Alert.alert("Error", "Village is required for owners");
    }

    setLoading(true);

    try {
      await authService.signup(role, {
        full_name: form.full_name,
        dob: form.dob,
        sex: form.sex,
        aadhar: form.aadhar,
        village: role === "owner" ? form.village : null,
        profile_photo: `https://ui-avatars.com/api/?name=${form.full_name}`,
        location: DEMO_LOCATION,
        language_pref: "en",
      });

      // 🔥 Switch app state
      await login(role);

    } catch (err) {
      Alert.alert("Signup Failed", err.error || "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.header}>Complete {role} Signup</Text>

        <TextInput
          placeholder="Full Name"
          placeholderTextColor="#94A3B8"
          style={styles.input}
          onChangeText={(v) => setForm({ ...form, full_name: v })}
        />

        <TextInput
          placeholder="DOB (YYYY-MM-DD)"
          placeholderTextColor="#94A3B8"
          style={styles.input}
          onChangeText={(v) => setForm({ ...form, dob: v })}
        />

        <TextInput
          placeholder="Aadhar Number"
          keyboardType="numeric"
          placeholderTextColor="#94A3B8"
          maxLength={12}
          style={styles.input}
          onChangeText={(v) => setForm({ ...form, aadhar: v })}
        />

        {role === "owner" && (
          <TextInput
            placeholder="Village"
            style={styles.input}
          placeholderTextColor="#94A3B8"
            onChangeText={(v) => setForm({ ...form, village: v })}
          />
        )}

        <TouchableOpacity
          style={styles.submitBtn}
          onPress={handleSignup}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.submitText}>Submit</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F7FA" },
  content: { padding: 25 },
  header: {
    fontSize: 28,
    fontWeight: "800",
    marginBottom: 20,
    color: "#1A1C1E",
  },
  input: {
    borderBottomWidth: 1,
    borderColor: "#CBD5E1",
    marginBottom: 20,
    fontSize: 16,
    paddingVertical: 6,
    color: "#1A1C1E",          // 👈 REQUIRED (typed text)
  },

  submitBtn: {
    backgroundColor: "#1A1C1E",
    padding: 18,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 10,
  },
  submitText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "700",
  },
});
