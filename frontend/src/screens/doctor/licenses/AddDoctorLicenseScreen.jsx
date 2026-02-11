import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from "react-native";

import AppText from "../../../components/AppText";

// 1. Updated Imports
import { pick, isCancel, types } from "@react-native-documents/picker";
import { doctorLicensesApi } from "../../../api/doctorLicensesApi";
import { uploadApi } from "../../../api/uploadApi";

const LICENSE_TYPES = ["VD", "AIT", "VP"];

export default function AddDoctorLicenseScreen({ navigation }) {
  const [saving, setSaving] = useState(false);
  const [fileMeta, setFileMeta] = useState(null);

  const [form, setForm] = useState({
    license_id: "",
    license_photo: "",
    type: "VD",
  });

  /* ---------------- PICK PDF ---------------- */
  const pickDocument = async () => {
    try {
      // 2. Use 'pick' and destructure the first element of the array
      const [res] = await pick({
        type: [types.pdf],
      });
      setFileMeta(res);
    } catch (err) {
      // 3. Updated cancellation check
      if (!isCancel(err)) {
        Alert.alert("Error", "Failed to pick document");
      }
    }
  };

  /* ---------------- UPLOAD ---------------- */
  const uploadLicenseDoc = async () => {
    if (!fileMeta) {
      Alert.alert("Missing Document", "Please select license PDF");
      return null;
    }

    try {
      const result = await uploadApi.uploadLicenseDoc(fileMeta);
      return result.doc_url;
    } catch (error) {
      Alert.alert("Upload Error", "Failed to upload the document to the server");
      return null;
    }
  };

  /* ---------------- SUBMIT ---------------- */
  const submit = async () => {
    if (!form.license_id || !form.type) {
      return Alert.alert("Missing Fields", "License ID and Type are required");
    }

    setSaving(true);
    try {
      const docUrl = await uploadLicenseDoc();
      if (!docUrl) {
        setSaving(false); // Stop if upload failed
        return;
      }

      await doctorLicensesApi.create({
        ...form,
        license_photo: docUrl,
      });

      navigation.goBack();
    } catch (err) {
      Alert.alert("Error", err?.error || "Failed to add license");
    } finally {
      setSaving(false);
    }
  };

  /* ---------------- UI ---------------- */
  return (
    <View style={styles.container}>
      <AppText style={styles.title}>Add License</AppText>

      <TextInput
        placeholder="License ID"
        placeholderTextColor="#94A3B8"
        style={styles.input}
        value={form.license_id}
        onChangeText={(v) => setForm({ ...form, license_id: v })}
      />

      {/* LICENSE TYPE */}
      <AppText style={styles.label}>License Type</AppText>
      <View style={styles.row}>
        {LICENSE_TYPES.map((t) => (
          <TouchableOpacity
            key={t}
            style={[
              styles.chip,
              form.type === t && styles.chipActive,
            ]}
            onPress={() => setForm({ ...form, type: t })}
          >
            <AppText
              style={[
                styles.chipText,
                form.type === t && styles.chipTextActive
              ]}
            >
              {t}
            </AppText>
          </TouchableOpacity>
        ))}
      </View>

      {/* PDF PICKER */}
      <AppText style={styles.label}>License Document (PDF)</AppText>
      <TouchableOpacity 
        style={[
          styles.fileBox, 
          fileMeta && { borderColor: '#1A1C1E', borderWidth: 1.5 }
        ]} 
        onPress={pickDocument}
      >
        <AppText style={styles.fileText}>
          {fileMeta ? `✅ ${fileMeta.name}` : "Select PDF document"}
        </AppText>
      </TouchableOpacity>

      {/* SUBMIT */}
      <TouchableOpacity
        style={[styles.btn, saving && { opacity: 0.7 }]}
        onPress={submit}
        disabled={saving}
      >
        {saving ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <AppText style={styles.btnText}>Save License</AppText>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FA",
    padding: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    marginBottom: 20,
    color: "#1A1C1E",
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: "#6C727A",
    marginTop: 20,
  },
  input: {
    borderBottomWidth: 1,
    borderColor: "#E2E8F0",
    fontSize: 16,
    marginBottom: 20,
    paddingVertical: 6,
    color: "#1A1C1E",
  },
  row: {
    flexDirection: "row",
    gap: 12,
    marginTop: 10,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: "#E2E8F0",
  },
  chipActive: { backgroundColor: "#1A1C1E" },
  chipText: { color: "#6C727A" },
  chipTextActive: { color: "#FFF", fontWeight: "700" },
  fileBox: {
    marginTop: 10,
    padding: 16,
    backgroundColor: "#FFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderStyle: 'dashed', // Visual cue that it's a drop/pick zone
  },
  fileText: {
    color: "#1A1C1E",
    fontSize: 14,
    fontWeight: "500",
  },
  btn: {
    marginTop: "auto", // Push to bottom
    backgroundColor: "#1A1C1E",
    padding: 16,
    borderRadius: 14,
    alignItems: "center",
  },
  btnText: { color: "#FFF", fontWeight: "700", fontSize: 16 },
});