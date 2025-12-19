// screens/doctor/EditDoctorProfileScreen.jsx

import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { doctorApi } from "../../../api/doctors";

export default function EditDoctorProfileScreen() {
  const navigation = useNavigation();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(null);

  /* -------- FETCH CURRENT DOCTOR FROM DB -------- */
  const fetchDoctor = async () => {
    try {
      const doctor = await doctorApi.getMe();

      setForm({
        profile_photo: doctor.profile_photo || "",
        full_name: doctor.full_name || "",
        email: doctor.email || "",
        dob: doctor.dob ? doctor.dob.slice(0, 10) : "",
        sex: doctor.sex || "",
        language_pref: doctor.language_pref || "en",
        aadhar: doctor.aadhar || "",
        facebook_id: doctor.facebook_id || "",
        instagram_id: doctor.instagram_id || "",
      });
    } catch (err) {
      Alert.alert("Error", err?.error || "Failed to load doctor profile");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctor();
  }, []);

  /* -------- SAVE -------- */
  const saveChanges = async () => {
    setSaving(true);
    try {
      await doctorApi.updateMe(form);
      Alert.alert("Success", "Profile updated successfully");
      navigation.goBack();
    } catch (err) {
      Alert.alert("Error", err?.error || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  /* -------- STATES -------- */
  if (loading || !form) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  /* -------- UI -------- */
  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Edit Doctor Profile</Text>

      <Field
        label="Profile Photo URL"
        value={form.profile_photo}
        onChange={(v) => setForm({ ...form, profile_photo: v })}
      />

      <Field
        label="Full Name"
        value={form.full_name}
        onChange={(v) => setForm({ ...form, full_name: v })}
      />

      <Field
        label="Email"
        value={form.email}
        onChange={(v) => setForm({ ...form, email: v })}
      />

      <Field
        label="Date of Birth (YYYY-MM-DD)"
        value={form.dob}
        onChange={(v) => setForm({ ...form, dob: v })}
      />

      <Field
        label="Sex"
        value={form.sex}
        onChange={(v) => setForm({ ...form, sex: v })}
      />

      <Field
        label="Language Preference"
        value={form.language_pref}
        onChange={(v) => setForm({ ...form, language_pref: v })}
      />

      <Field
        label="Aadhar"
        value={form.aadhar}
        onChange={(v) => setForm({ ...form, aadhar: v })}
      />

      <Field
        label="Facebook ID"
        value={form.facebook_id}
        onChange={(v) => setForm({ ...form, facebook_id: v })}
      />

      <Field
        label="Instagram ID"
        value={form.instagram_id}
        onChange={(v) => setForm({ ...form, instagram_id: v })}
      />

      <TouchableOpacity
        style={styles.saveBtn}
        onPress={saveChanges}
        disabled={saving}
      >
        {saving ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <Text style={styles.saveText}>Save Changes</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

/* -------- SMALL COMPONENT -------- */
const Field = ({ label, value, onChange }) => (
  <>
    <Text style={styles.label}>{label}</Text>
    <TextInput
      style={styles.input}
      value={value}
      onChangeText={onChange}
      placeholder={label}
      placeholderTextColor="#94A3B8"
    />
  </>
);

/* -------- STYLES -------- */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F7FA", padding: 20 },

  center: { flex: 1, justifyContent: "center", alignItems: "center" },

  title: {
    fontSize: 24,
    fontWeight: "800",
    marginBottom: 20,
    color: "#1A1C1E",
  },

  label: {
    fontSize: 12,
    fontWeight: "700",
    color: "#6C727A",
    marginTop: 18,
  },

  input: {
    borderBottomWidth: 1,
    borderColor: "#E2E8F0",
    fontSize: 16,
    paddingVertical: 6,
    color: "#1A1C1E",
  },

  saveBtn: {
    backgroundColor: "#1A1C1E",
    padding: 18,
    borderRadius: 16,
    alignItems: "center",
    marginTop: 40,
  },

  saveText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "700",
  },
});
