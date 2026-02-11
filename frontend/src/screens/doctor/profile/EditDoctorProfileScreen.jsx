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
  PermissionsAndroid,
  Platform,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { doctorApi } from "../../../api/doctors";

import Geolocation from "react-native-geolocation-service";
import Geocoder from "react-native-geocoding";

import AppText from "../../../components/AppText";


import DateTimePicker from "@react-native-community/datetimepicker";
import Icon from "react-native-vector-icons/MaterialIcons";

export default function EditDoctorProfileScreen() {
  Geocoder.init("AIzaSyBbmOijZ8hCRJvZN8AHHlp-UNCOoGKJS8s");

  const navigation = useNavigation();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);

  const [form, setForm] = useState(null);
  const [showDatePicker, setShowDatePicker] = useState(false);

  /* -------- FETCH CURRENT DOCTOR -------- */
  const fetchDoctor = async () => {
    try {
      const doctor = await doctorApi.getMe();

      setForm({
        full_name: doctor.full_name || "",
        email: doctor.email || "",
        dob: doctor.dob ? doctor.dob.slice(0, 10) : "",
        sex: doctor.sex,
        language_pref: doctor.language_pref || "en",
        aadhar: doctor.aadhar || "",
        facebook_id: doctor.facebook_id || "",
        instagram_id: doctor.instagram_id || "",
        address: doctor.address || "",
        location: doctor.location || null,
      });
    } catch (err) {
      Alert.alert("Error", err?.error || "Failed to load doctor profile");
    } finally {
      setLoading(false);
    }
  };

  /* -------- LOCATION PERMISSION -------- */
  const requestPermissions = async () => {
    if (Platform.OS !== "android") return true;

    const granted = await PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
    );

    if (!granted) {
      const result = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
      );
      return result === PermissionsAndroid.RESULTS.GRANTED;
    }

    return true;
  };

  /* -------- AUTO FILL ADDRESS -------- */
  const fillAddress = async (fill = true) => {
    const allowed = await requestPermissions();

    if (!allowed) {
      return Alert.alert(
        "Permission required",
        "Location permission is needed to auto-fill address"
      );
    }

    setLocationLoading(true);

    Geolocation.getCurrentPosition(
      async (position) => {
        const coords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };

        setForm((prev) => ({ ...prev, location: coords }));

        if (fill) {
          try {
            const json = await Geocoder.from(coords.lat, coords.lng);
            const address = json.results[0].formatted_address;

            Alert.alert("Use this address?", address, [
              {
                text: "Use this address",
                style: "default",
                onPress: () =>
                  setForm((prev) => ({ ...prev, address: address })),
              },
              {
                text: "i will fill on my own",
                style: "cancel",
              },
            ]);
          } catch (err) {
            Alert.alert("Error", "Failed to fetch address");
          }
        }

        setLocationLoading(false);
      },
      (error) => {
        setLocationLoading(false);
        Alert.alert("Location error", error.message);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 10000,
      }
    );
  };

  /* -------- DOB -------- */
  const onDateChange = (_, selectedDate) => {
    setShowDatePicker(false);
    if (!selectedDate) return;

    const yyyy = selectedDate.getFullYear();
    const mm = String(selectedDate.getMonth() + 1).padStart(2, "0");
    const dd = String(selectedDate.getDate()).padStart(2, "0");

    setForm((prev) => ({ ...prev, dob: `${yyyy}-${mm}-${dd}` }));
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
      <AppText style={styles.title}>Edit Doctor Profile</AppText>

      <Field label="Full Name" value={form.full_name}
        onChange={(v) => setForm((p) => ({ ...p, full_name: v }))} />

      <Field label="Email" value={form.email}
        onChange={(v) => setForm((p) => ({ ...p, email: v }))} />

      <AppText style={styles.label}>Date of Birth</AppText>
      <TouchableOpacity style={styles.dateInput} onPress={() => setShowDatePicker(true)}>
        <AppText style={[styles.dateText, !form.dob && { color: "#94A3B8" }]}>
          {form.dob || "Select date"}
        </AppText>
      </TouchableOpacity>

      {showDatePicker && (
        <DateTimePicker
          value={new Date(form.dob || Date.now())}
          mode="date"
          maximumDate={new Date()}
          onChange={onDateChange}
        />
      )}

      <AppText style={styles.label}>Sex</AppText>
      <View style={styles.toggleRow}>
        {["M", "F"].map((s) => (
          <TouchableOpacity
            key={s}
            style={[styles.toggleBtn, form.sex === s && styles.toggleActive]}
            onPress={() => setForm((p) => ({ ...p, sex: s }))}
          >
            <AppText style={[styles.toggleText, form.sex === s && styles.toggleTextActive]}>
              {s === "M" ? "Male" : "Female"}
            </AppText>
          </TouchableOpacity>
        ))}
      </View>

      <Field label="Language Preference" value={form.language_pref}
        onChange={(v) => setForm((p) => ({ ...p, language_pref: v }))} />

      <Field label="Aadhar" value={form.aadhar}
        onChange={(v) => setForm((p) => ({ ...p, aadhar: v }))} />

      {/* -------- address + LOCATION -------- */}
      <AppText style={styles.label}>address</AppText>

      <View style={styles.addressRow}>
        <TextInput
          style={[styles.input, { flex: 1 }]}
          value={form.address}
          placeholder="address"
          placeholderTextColor="#94A3B8"
          onChangeText={(v) => setForm((p) => ({ ...p, address: v }))}
        />
        <TouchableOpacity style={styles.locationBtn} onPress={() => fillAddress(true)}>
          <Icon name="my-location" size={22} />
        </TouchableOpacity>
      </View>

      {locationLoading && (
        <View style={{ flexDirection: "row", gap: 10, marginTop: 8 }}>
          <ActivityIndicator />
          <AppText>Fetching current address</AppText>
        </View>
      )}

      <Field label="Facebook ID" value={form.facebook_id}
        onChange={(v) => setForm((p) => ({ ...p, facebook_id: v }))} />

      <Field label="Instagram ID" value={form.instagram_id}
        onChange={(v) => setForm((p) => ({ ...p, instagram_id: v }))} />

      <TouchableOpacity style={styles.saveBtn} onPress={saveChanges} disabled={saving}>
        {saving ? <ActivityIndicator color="#FFF" /> : <AppText style={styles.saveText}>Save Changes</AppText>}
      </TouchableOpacity>
    </ScrollView>
  );
}

/* -------- SMALL COMPONENT -------- */
const Field = ({ label, value, onChange }) => (
  <>
    <AppText style={styles.label}>{label}</AppText>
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

  title: { fontSize: 24, fontWeight: "800", marginBottom: 20 },
  label: { fontSize: 12, fontWeight: "700", color: "#6C727A", marginTop: 18 },

  input: {
    borderBottomWidth: 1,
    borderColor: "#E2E8F0",
    fontSize: 16,
    paddingVertical: 6,
  },

  addressRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  locationBtn: { padding: 6 },

  saveBtn: {
    backgroundColor: "#1A1C1E",
    padding: 18,
    borderRadius: 16,
    alignItems: "center",
    marginTop: 40,
  },

  saveText: { color: "#FFF", fontWeight: "700" },

  toggleRow: { flexDirection: "row", marginTop: 10, gap: 12 },
  toggleBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: "center",
  },
  toggleActive: { backgroundColor: "#1A1C1E", borderColor: "#1A1C1E" },
  toggleText: { fontWeight: "600" },
  toggleTextActive: { color: "#FFF" },
});
