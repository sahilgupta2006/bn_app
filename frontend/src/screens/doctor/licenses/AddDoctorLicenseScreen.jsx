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

// 1. Updated Imports
import { pick, isCancel, types } from "@react-native-documents/picker";
import { doctorLicensesApi } from "../../../api/doctorLicensesApi";
import { uploadApi } from "../../../api/uploadApi";
import { colors } from "../../../theme/colors";
import { theme } from "../../../theme/theme";
import FadeInView from "../../../components/animations/FadeInView";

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
    <FadeInView style={styles.container}>
      <Text style={[styles.title, theme.fonts.headlineMedium]}>Add License</Text>

      <TextInput
        placeholder="License ID"
        placeholderTextColor={colors.gray}
        style={[styles.input, theme.fonts.bodyLarge]}
        value={form.license_id}
        onChangeText={(v) => setForm({ ...form, license_id: v })}
      />

      {/* LICENSE TYPE */}
      <Text style={[styles.label, theme.fonts.labelLarge]}>License Type</Text>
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
            <Text
              style={[
                styles.chipText,
                theme.fonts.labelMedium,
                form.type === t && styles.chipTextActive
              ]}
            >
              {t}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* PDF PICKER */}
      <Text style={[styles.label, theme.fonts.labelLarge]}>License Document (PDF)</Text>
      <TouchableOpacity 
        style={[
          styles.fileBox, 
          fileMeta && { borderColor: colors.primary, borderWidth: 1.5 }
        ]} 
        onPress={pickDocument}
      >
        <Text style={[styles.fileText, theme.fonts.bodyMedium]}>
          {fileMeta ? `✅ ${fileMeta.name}` : "Select PDF document"}
        </Text>
      </TouchableOpacity>

      {/* SUBMIT */}
      <TouchableOpacity
        style={[styles.btn, saving && { opacity: 0.7 }]}
        onPress={submit}
        disabled={saving}
      >
        {saving ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <Text style={[styles.btnText, theme.fonts.labelLarge]}>Save License</Text>
        )}
      </TouchableOpacity>
    </FadeInView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: 20,
  },
  title: {
    marginBottom: 20,
    color: colors.textPrimary,
  },
  label: {
    color: colors.gray,
    marginTop: 20,
  },
  input: {
    borderBottomWidth: 1,
    borderColor: colors.border,
    marginBottom: 20,
    paddingVertical: 6,
    color: colors.textPrimary,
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
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.textSecondary },
  chipTextActive: { color: colors.white, fontWeight: "700" },
  fileBox: {
    marginTop: 10,
    padding: 16,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: 'dashed', // Visual cue that it's a drop/pick zone
  },
  fileText: {
    color: colors.textPrimary,
  },
  btn: {
    marginTop: "auto", // Push to bottom
    backgroundColor: colors.primary,
    padding: 16,
    borderRadius: theme.roundness,
    alignItems: "center",
  },
  btnText: { color: colors.white },
});