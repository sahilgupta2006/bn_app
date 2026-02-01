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
  Linking
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { ownerApi } from "../../../api/owners";

import Geolocation from "react-native-geolocation-service";
import Geocoder from "react-native-geocoding";

import DateTimePicker from "@react-native-community/datetimepicker";
// import { Icon } from "react-native-vector-icons/Icon";
import Icon from "react-native-vector-icons/MaterialIcons";
import { colors } from "../../../theme/colors";
import { theme } from "../../../theme/theme";
import FadeInView from "../../../components/animations/FadeInView";

export default function EditOwnerProfileScreen() {
  Geocoder.init("REDACTED_GOOGLE_API_KEY");
  
  const navigation = useNavigation();

  const [loading, setLoading] = useState(true);

  const [locationLoading, setLocationLoading] = useState(false);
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
        address: owner.address || ""
      });
    } catch (err) {
      Alert.alert("Error", err?.error || "Failed to load doctor profile");
    } finally {
      setLoading(false);
    }
  };

  const requestPermissions = async () => {
          if (Platform.OS !== "android") return true;
      
          const initB = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
      
          if (!initB) {
            const result = await PermissionsAndroid.request(
              PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
            );
      
            return result === PermissionsAndroid.RESULTS.GRANTED;
          }
      
          return true;
        };
    
      const fillAddress = async (fill) => {
        const b = await requestPermissions();
        // Alert.alert(String(b));
    
        if (b) {    
          const coords = {lat: null, lng: null};

          setLocationLoading(true);
    
          Geolocation.getCurrentPosition(async (position) => {
              // Linking.openSettings();
              coords.lat = position.coords.latitude;
              coords.lng = position.coords.longitude;

              setForm((prev) => ({...prev, location: coords}));
  
                if (!coords.lat || !coords.lng){
                setLocationLoading(false);
                return  Alert.alert("Error fetching your current location", "", 
                  [{
                    text: "Retry",
                    onPress: async () => {fillAddress()},
                    style: "default"
                  }]
                );
              }

              if (fill) {
                try {
                  const json = await Geocoder.from(coords.lat, coords.lng);
                  const address = json.results[0].formatted_address;

                  setLocationLoading(false);
          
                  Alert.alert("Use this address?", address, [
                    {
                      text: "Use this address",
                      onPress: () => setForm((prev) => ({...prev, address: address})),
                      style: "default"
                    },
                    {
                      text: "I will fill on my own",
                      onPress: () => setForm((prev) => ({...prev, address: ""})),
                      style: "cancel"
                    }
                  ]);
                } catch (error) {
                  setLocationLoading(false);
                  Alert.alert("Error auto-filling your address.", error.message || "UNKNOWN_ERROR", [
                    {
                      text: "OK",
                      style: "cancel"
                    }
                  ]);
                }
              } else {
                setLocationLoading(false);
              }
  
              
            },
          (error) => {
            setLocationLoading(false);
            Alert.alert("Error fetching your current location", error.message || "UNKNOWN_ERROR");
  
            return;
          },
          {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 10000,
            showLocationDialog: true
          });
    
    
        } else {
          Alert.alert("Location permission has not been granted!", "Grant location permission from app settings for address auto-fill.",
            [{
              text: "Cancel",
              style: "cancel"
          },
          {text: "Take me to settings",
            style: "default",
            onPress: () => Linking.openSettings()
          }
        ]);
        }
      };

  const onDateChange = (_, selectedDate) => {
    setShowDatePicker(false);

    if (!selectedDate) return;

    const yyyy = selectedDate.getFullYear();
    const mm = String(selectedDate.getMonth()+1).padStart(2, "0");
    const dd = String(selectedDate.getDate()).padStart(2, "0");

    setForm((prev) => ({ 
      ...prev,
      dob: `${yyyy}-${mm}-${dd}`
    }));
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
    <FadeInView style={styles.container}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <Text style={styles.title}>Edit Owner Profile</Text>

        <Field
          label="Full Name"
          value={form.full_name}
          onChange={(v) => setForm((prev) => ({ ...prev, full_name: v }))}
        />

        <Field
          label="Email"
          value={form.email}
          onChange={(v) => setForm((prev) => ({ ...prev, email: v }))}
        />

        <Text style={styles.label}>Date of Birth</Text>

        <TouchableOpacity
          style={styles.dateInput}
          onPress={() => setShowDatePicker(true)}
        >
          <Text
            style={[
              styles.dateText,
              !form.dob && { color: colors.gray },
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
            themeVariant="light"
          />
        )}

        <Text style={styles.label}>Sex</Text>

        <View style={styles.toggleRow}>
          <TouchableOpacity
            style={[
              styles.toggleBtn,
              form.sex === "M" && styles.toggleActive,
            ]}
            onPress={() => setForm((prev) => ({ ...prev, sex: "M" }))}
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
            onPress={() => setForm((prev) => ({ ...prev, sex: "F" }))}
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
          onChange={(v) => setForm((prev) => ({ ...prev, language_pref: v }))}
        />

        <Field
          label="Aadhar"
          value={form.aadhar}
          onChange={(v) => setForm((prev) => ({ ...prev, aadhar: v }))}
        />

        <Text style={styles.label}>Address</Text>

        <View style={styles.addressRow}>
          <TextInput
            style={[styles.input, { flex: 1 }]}
            value={form.address}
            placeholder="Address"
            placeholderTextColor={colors.gray}
            onChangeText={(v) =>
              setForm((prev) => ({ ...prev, address: v }))
            }
          />

          <TouchableOpacity
            style={styles.locationBtn}
            onPress={() => fillAddress(true)}
          >
            <Icon name="crosshairs-gps" size={22} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {locationLoading && (
          <View style={{ flexDirection: "row", gap: 10, marginTop: 10 }}>
            <ActivityIndicator color={colors.primary} />
            <Text style={{ color: colors.textPrimary }}>Fetching current address...</Text>
          </View>
        )}

        <Field
          label="Facebook ID"
          value={form.facebook_id}
          onChange={(v) => setForm((prev) => ({ ...prev, facebook_id: v }))}
        />

        <Field
          label="Instagram ID"
          value={form.instagram_id}
          onChange={(v) => setForm((prev) => ({ ...prev, instagram_id: v }))}
        />

        <TouchableOpacity
          style={styles.saveBtn}
          onPress={saveChanges}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.saveText}>Save Changes</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </FadeInView>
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
      placeholderTextColor={colors.gray}
    />
  </>
);

/* -------- STYLES -------- */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 20 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },

  title: {
    fontSize: 24,
    fontWeight: "800",
    marginBottom: 20,
    color: colors.textPrimary,
  },

  label: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.gray,
    marginTop: 18,
  },

  input: {
    borderBottomWidth: 1,
    borderColor: colors.border,
    fontSize: 16,
    paddingVertical: 6,
    color: colors.textPrimary,
  },

  dateText: {
    fontSize: 16,
    color: colors.textPrimary,
  },
  
  dateInput: {
    borderBottomWidth: 1,
    borderColor: colors.border,
    paddingVertical: 8,
  },

  addressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  locationBtn: {
    padding: 6,
  },

  saveBtn: {
    backgroundColor: colors.primary,
    padding: 18,
    borderRadius: theme.roundness,
    alignItems: "center",
    marginTop: 40,
    elevation: 2,
  },

  saveText: {
    color: colors.white,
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
    borderColor: colors.border,
    paddingVertical: 12,
    borderRadius: theme.roundness,
    alignItems: "center",
    backgroundColor: colors.surface,
  },

  toggleActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },

  toggleText: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.textPrimary,
  },

  toggleTextActive: {
    color: colors.white,
  },
});
