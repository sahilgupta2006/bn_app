import React, { useState } from "react";
import {
  View,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Text,
  Alert,
  ActivityIndicator,
  Linking,
} from "react-native";
import { pick, isCancel, types } from "@react-native-documents/picker";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

import { doctorLicensesApi } from "../../../api/doctorLicensesApi";
import { uploadApi } from "../../../api/uploadApi";

import { colors } from "../../../theme/colors";
import { theme } from "../../../theme/theme";
import FadeInView from "../../../components/animations/FadeInView";

export default function EditDoctorLicenseScreen({ route, navigation }) {
  const { license } = route.params;

  const [saving, setSaving] = useState(false);

  // existing doc url
  const [existingDoc] = useState(license.license_photo);

  // new picked pdf (if any)
  const [newDoc, setNewDoc] = useState(null);

  const [licenseId, setLicenseId] = useState(license.license_id);

  /* ---------------- PICK PDF ---------------- */
  const pickPdf = async () => {
    try {
      // 2. Use 'pick' and destructure first element
      const [res] = await pick({
        type: [types.pdf],
      });

      setNewDoc(res);
    } catch (err) {
      // 3. Updated cancel check
      if (!isCancel(err)) {
        Alert.alert("Error", "Failed to pick document");
      }
    }
  };

  /* ---------------- OPEN PDF ---------------- */
  const openPdf = async (url) => {
    if (!url) return;

    const supported = await Linking.canOpenURL(url);
    if (!supported) {
      Alert.alert("Error", "Cannot open document");
      return;
    }

    Linking.openURL(url);
  };

  /* ---------------- SAVE ---------------- */
  const save = async () => {
    try {
      setSaving(true);

      let finalDocUrl = existingDoc;

      // upload only if user selected new pdf
      if (newDoc) {
        const uploadRes = await uploadApi.uploadLicenseDoc(newDoc);
        finalDocUrl = uploadRes.doc_url;
      }

      await doctorLicensesApi.update(license.type, {
        license_id: licenseId,
        license_photo: finalDocUrl,
      });

      navigation.goBack();
    } catch (err) {
      Alert.alert("Error", err?.error || "Update failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <FadeInView style={styles.container}>
      <Text style={styles.title}>Edit License</Text>

      {/* LICENSE ID */}
      <TextInput
        style={styles.input}
        value={licenseId}
        onChangeText={setLicenseId}
        placeholder="License ID"
        placeholderTextColor={colors.gray}
      />

      {/* CURRENT DOC */}
      {existingDoc && !newDoc && (
        <TouchableOpacity
          style={styles.pdfBox}
          onPress={() => openPdf(existingDoc)}
        >
          <Icon name="file-pdf-box" size={24} color={colors.textPrimary} style={{ marginRight: 8 }} />
          <Text style={styles.pdfText}>View Current License</Text>
        </TouchableOpacity>
      )}

      {/* NEW DOC SELECTED */}
      {newDoc && (
        <View style={styles.pdfBox}>
          <Icon name="check-circle" size={24} color={colors.primary} style={{ marginRight: 8 }} />
          <Text style={[styles.pdfText, { color: colors.textPrimary }]}>{newDoc.name}</Text>
        </View>
      )}

      {/* PICK BUTTON */}
      <TouchableOpacity style={styles.pickBtn} onPress={pickPdf}>
        <Text style={styles.pickText}>
          {newDoc ? "Change PDF" : "Update License PDF"}
        </Text>
      </TouchableOpacity>

      {/* SAVE */}
      <TouchableOpacity
        style={[styles.btn, saving && { opacity: 0.7 }]}
        onPress={save}
        disabled={saving}
      >
        {saving ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <Text style={styles.btnText}>Save Changes</Text>
        )}
      </TouchableOpacity>
    </FadeInView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: colors.background,
    flex: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    marginBottom: 20,
    color: colors.textPrimary,
  },
  input: {
    borderBottomWidth: 1,
    borderColor: colors.border,
    fontSize: 16,
    marginBottom: 20,
    paddingVertical: 6,
    color: colors.textPrimary,
  },
  pdfBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pdfText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  pickBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    borderRadius: theme.roundness,
    alignItems: "center",
    marginBottom: 20,
    backgroundColor: colors.surface,
  },
  pickText: {
    fontWeight: "700",
    color: colors.textPrimary,
  },
  btn: {
    backgroundColor: colors.primary,
    padding: 16,
    borderRadius: theme.roundness,
    alignItems: "center",
    marginTop: 'auto', // Keeps the button at the bottom
  },
  btnText: {
    color: colors.white,
    fontWeight: "700",
    fontSize: 16,
  },
});