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
import { ownerApi } from "../../../api/owners";

import DateTimePicker from "@react-native-community/datetimepicker";

export default function EditDoctorProfileScreen() {
  const navigation = useNavigation();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(null);

  const [showDatePicker, setShowDatePicker] = useState(false);

  /* -------- FETCH CURRENT DOCTOR FROM DB -------- */
  const fetchOwner = async () => {
    try {
      const owner = await ownerApi.getMe();

      setForm({
        full_name: owner.full_name || "",
        email: owner.email || "",
        dob: owner.dob ? owner.dob.slice(0, 10) : "",
        sex: owner.sex,
        language_pref: owner.language_pref || "en",
        aadhar: owner.aadhar || "",
        facebook_id: owner.facebook_id || "",
        instagram_id: owner.instagram_id || "",
        village: owner.village || ""
      });
    } catch (err) {
      Alert.alert("Error", err?.error || "Failed to load doctor profile");
    } finally {
      setLoading(false);
    }
  };

  const onDateChange = (_, selectedDate) => {
    setShowDatePicker(false);

    if (!selectedDate) return;

    const yyyy = selectedDate.getFullYear();
    const mm = String(selectedDate.getMonth()+1).padStart(2, "0");
    const dd = String(selectedDate.getDate()).padStart(2, "0");

    setForm({
      ...form,
      dob: `${yyyy}-${mm}-${dd}`
    });
  };

  useEffect(() => {
    fetchOwner();
  }, []);

  /* -------- SAVE -------- */
  const saveChanges = async () => {
    setSaving(true);
    try {
      await ownerApi.updateMe(form);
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
      <Text style={styles.title}>Edit Owner Profile</Text>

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

      <Text style={styles.label}>Date of Birth</Text>

      <TouchableOpacity
        style={styles.dateInput}
        onPress={() => setShowDatePicker(true)}
      >
        <Text
          style={[
            styles.dateText,
            !form.dob && { color: "#94A3B8" },
          ]}
        >
          {form.dob || "Select date"}
        </Text>
      </TouchableOpacity>

      {showDatePicker && (
        <DateTimePicker
          value={form.dob ? new Date(form.dob) : new Date()}
          mode="date"
          display={Platform.OS === "ios" ? "spinner" : "default"}
          onChange={onDateChange}
          maximumDate={new Date()}
        />
      )}



      <Text style={styles.label}>Sex</Text>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[
            styles.toggleBtn,
            form.sex === "M" && styles.toggleActive,
          ]}
          onPress={() => setForm({ ...form, sex: "M" })}
        >
          <Text
            style={[
              styles.toggleText,
              form.sex === "M" && styles.toggleTextActive,
            ]}
          >
            Male
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.toggleBtn,
            form.sex === "F" && styles.toggleActive,
          ]}
          onPress={() => setForm({ ...form, sex: "F" })}
        >
          <Text
            style={[
              styles.toggleText,
              form.sex === "F" && styles.toggleTextActive,
            ]}
          >
            Female
          </Text>
        </TouchableOpacity>
      </View>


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
        label="Village"
        value={form.village}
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

  toggleRow: {
    flexDirection: "row",
    marginTop: 10,
    gap: 12,
  },

  toggleBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: "center",
    backgroundColor: "#FFF",
  },

  toggleActive: {
    backgroundColor: "#1A1C1E",
    borderColor: "#1A1C1E",
  },

  toggleText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1A1C1E",
  },

  toggleTextActive: {
    color: "#FFF",
  },

});
