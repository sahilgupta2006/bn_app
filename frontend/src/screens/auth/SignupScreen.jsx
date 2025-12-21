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
  Image, // 🆕
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { launchImageLibrary } from "react-native-image-picker"; // 🆕

import { authService } from "../../api/authService";
import { uploadApi } from "../../api/uploadApi"; // 🆕
import { useAuth } from "../../context/AuthContext";

export default function SignupScreen({ route }) {
  const { login } = useAuth();

  const lockedRole = route?.params?.role || null;
  const [role, setRole] = useState(lockedRole || "owner");

  const [loading, setLoading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);

  const [photo, setPhoto] = useState(null); // 🆕
  const [form, setForm] = useState({
    full_name: "",
    dob: "",
    sex: "M",
    aadhar: "",
    village: "",
  });

  const LOCATION = { lat: 25.4358, lng: 81.8463 };

  const pickPhoto = async () => {
    const result = await launchImageLibrary({
      mediaType: "photo",
      quality: 0.8,
    });

    if (result.didCancel) return;
    if (result.errorCode) {
      Alert.alert("Error", result.errorMessage);
      return;
    }

    setPhoto(result.assets[0]);
  };

  const onDateChange = (_, date) => {
    setShowDatePicker(false);
    if (!date) return;

    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const dd = String(date.getDate()).padStart(2, "0");

    setForm({ ...form, dob: `${yyyy}-${mm}-${dd}` });
  };

  const handleSignup = async () => {
    if (!photo) {
      return Alert.alert("Error", "Profile photo is required");
    }

    if (!form.full_name || !form.aadhar || !form.dob) {
      return Alert.alert("Error", "Please fill all required fields");
    }

    if (role === "owner" && !form.village) {
      return Alert.alert("Error", "Village is required for owners");
    }

    setLoading(true);

    try {
      // 🆕 1. upload profile photo
      const { photo_url } = await uploadApi.uploadProfilePhoto(photo);

      // 2. signup
      await authService.signup(role, {
        profile_photo: photo_url,
        full_name: form.full_name,
        location: LOCATION,
        sex: form.sex,
        aadhar: form.aadhar,
        dob: form.dob,
        village: role === "owner" ? form.village : null,
        language_pref: "en",
      });

      await login(role);
    } catch (err) {
      Alert.alert("Signup Failed", err.error || err.message || "Signup failed");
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

        {/* 🆕 PROFILE PHOTO (minimal, clean) */}
        <TouchableOpacity style={styles.photoWrapper} onPress={pickPhoto}>
          {photo ? (
            <Image source={{ uri: photo.uri }} style={styles.photo} />
          ) : (
            <View style={styles.photoPlaceholder}>
              <Text style={styles.photoText}>Add Photo</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* ROLE TOGGLE (only if role not locked) */}
        {!lockedRole && (
          <View style={styles.switchRow}>
            <TouchableOpacity
              style={[styles.switchBtn, role === "owner" && styles.ownerActive]}
              onPress={() => setRole("owner")}
            >
              <Text style={[styles.switchText, role === "owner" && styles.switchTextActive]}>
                OWNER
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.switchBtn, role === "doctor" && styles.doctorActive]}
              onPress={() => setRole("doctor")}
            >
              <Text style={[styles.switchText, role === "doctor" && styles.switchTextActive]}>
                DOCTOR
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <Text style={styles.title}>
          Signup as {role === "owner" ? "Cattle Owner" : "Doctor"}
        </Text>

        <TextInput
          placeholder="Full Name"
          style={styles.input}
          placeholderTextColor="#6C727A"
          onChangeText={(v) => setForm({ ...form, full_name: v })}
        />

        <View style={styles.toggleRow}>
          {["M", "F"].map((s) => (
            <TouchableOpacity
              key={s}
              style={[styles.toggleBtn, form.sex === s && styles.toggleActive]}
              onPress={() => setForm({ ...form, sex: s })}
            >
              <Text style={[styles.toggleText, form.sex === s && styles.toggleTextActive]}>
                {s === "M" ? "Male" : "Female"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.input} onPress={() => setShowDatePicker(true)}>
          <Text style={styles.dateText}>{form.dob || "Date of Birth (YYYY-MM-DD)"}</Text>
        </TouchableOpacity>

        {showDatePicker && (
          <DateTimePicker value={new Date()} mode="date" onChange={onDateChange} />
        )}

        <TextInput
          placeholder="Aadhar Number"
          keyboardType="numeric"
          maxLength={12}
          style={styles.input}
          placeholderTextColor="#6C727A"
          onChangeText={(v) => setForm({ ...form, aadhar: v })}
        />

        {role === "owner" && (
          <TextInput
            placeholder="Village"
            style={styles.input}
            placeholderTextColor="#6C727A"
            onChangeText={(v) => setForm({ ...form, village: v })}
          />
        )}

        <TouchableOpacity style={styles.submitBtn} onPress={handleSignup} disabled={loading}>
          {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.submitText}>Create Account</Text>}
        </TouchableOpacity>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}



const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FA",
  },
  content: {
    padding: 30,
  },

  title: {
    fontSize: 28,
    fontWeight: "800",
    color: "#1A1C1E",
    marginVertical: 25,
  },

  input: {
    borderBottomWidth: 1,
    borderColor: "#CBD5E1",
    paddingVertical: 10,
    marginBottom: 20,
    fontSize: 16,
    color: "#1A1C1E",
  },

  dateText: {
    fontSize: 16,
    color: "#1A1C1E",
  },

  /* ROLE SWITCH */
  switchRow: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 6,
    elevation: 4,
  },
  switchBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: "center",
  },
  ownerActive: {
    backgroundColor: "#4CAF50",
  },
  doctorActive: {
    backgroundColor: "#2196F3",
  },
  switchText: {
    fontWeight: "700",
    color: "#1A1C1E",
  },
  switchTextActive: {
    color: "#FFFFFF",
  },

  /* SEX TOGGLE */
  toggleRow: {
    flexDirection: "row",
    marginBottom: 20,
    gap: 12,
  },
  toggleBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: "center",
  },
  toggleActive: {
    backgroundColor: "#1A1C1E",
    borderColor: "#1A1C1E",
  },
  toggleText: {
    color: "#1A1C1E",
    fontWeight: "600",
  },
  toggleTextActive: {
    color: "#FFFFFF",
  },

  submitBtn: {
    backgroundColor: "#1A1C1E",
    paddingVertical: 18,
    borderRadius: 20,
    alignItems: "center",
    marginTop: 10,
  },
  submitText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },

  photoWrapper: {
    alignSelf: "center",
    marginBottom: 20,
  },
  photo: {
    width: 110,
    height: 110,
    borderRadius: 55,
  },
  photoPlaceholder: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: "#E5E7EB",
    justifyContent: "center",
    alignItems: "center",
  },
  photoText: {
    fontWeight: "600",
    color: "#1A1C1E",
  },

});
