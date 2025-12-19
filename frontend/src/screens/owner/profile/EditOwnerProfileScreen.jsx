import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
} from "react-native";
import { ownerApi } from "../../../api/owners";
import { useNavigation } from "@react-navigation/native";

export default function EditOwnerProfileScreen() {
  const navigation = useNavigation();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    village: "",
    gstin: "",
    facebook_id: "",
    instagram_id: "",
    language_pref: "en",
  });

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const data = await ownerApi.getMe();

      setForm({
        full_name: data.full_name || "",
        email: data.email || "",
        village: data.village || "",
        gstin: data.gstin || "",
        facebook_id: data.facebook_id || "",
        instagram_id: data.instagram_id || "",
        language_pref: data.language_pref || "en",
      });
    } catch (err) {
      Alert.alert("Error", err.error || "Failed to load profile");
    } finally {
      setLoading(false);
    }
  };

  // converts "" → null so backend can clear fields
  const normalizePayload = (obj) => {
    const out = {};
    Object.keys(obj).forEach((k) => {
      out[k] = obj[k].trim() === "" ? null : obj[k];
    });
    return out;
  };

  const handleSave = async () => {
    if (!form.full_name.trim()) {
      return Alert.alert("Error", "Full name is required");
    }

    setSaving(true);
    try {
      await ownerApi.updateMe(normalizePayload(form));

      Alert.alert("Success", "Profile updated successfully");
      navigation.goBack();
    } catch (err) {
      Alert.alert("Update failed", err.error || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.sectionTitle}>Basic Information</Text>

      <Field
        label="Full Name"
        value={form.full_name}
        onChange={(v) => setForm({ ...form, full_name: v })}
      />

      <Field
        label="Email"
        value={form.email}
        keyboardType="email-address"
        onChange={(v) => setForm({ ...form, email: v })}
      />

      <Field
        label="Village"
        value={form.village}
        onChange={(v) => setForm({ ...form, village: v })}
      />

      <Field
        label="GSTIN (optional)"
        value={form.gstin}
        autoCapitalize="characters"
        onChange={(v) => setForm({ ...form, gstin: v })}
      />

      <Text style={styles.sectionTitle}>Social</Text>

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
        style={styles.saveButton}
        onPress={handleSave}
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

/* ---------- Reusable Field ---------- */

function Field({
  label,
  value,
  onChange,
  keyboardType = "default",
  autoCapitalize = "sentences",
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChange}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        placeholderTextColor="#94A3B8"
      />
    </View>
  );
}

/* ---------- Styles ---------- */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FA",
    padding: 20,
  },

  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  sectionTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#2196F3",
    textTransform: "uppercase",
    marginTop: 25,
    marginBottom: 10,
  },

  field: {
    marginBottom: 20,
  },

  label: {
    fontSize: 12,
    fontWeight: "700",
    color: "#6C727A",
    marginBottom: 6,
  },

  input: {
    borderBottomWidth: 1,
    borderColor: "#E2E8F0",
    fontSize: 16,
    paddingVertical: 6,
    color: "#1A1C1E",
  },

  saveButton: {
    backgroundColor: "#1A1C1E",
    padding: 18,
    borderRadius: 16,
    alignItems: "center",
    marginTop: 40,
    marginBottom: 30,
  },

  saveText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "700",
  },
});
