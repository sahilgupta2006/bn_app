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

// 1. Updated Imports
import { pick, isCancel, types } from "@react-native-documents/picker";
import AppText from "../../../components/AppText";

import { doctorLicensesApi } from "../../../api/doctorLicensesApi";
import { useTranslation } from "react-i18next";
import { uploadApi } from "../../../api/uploadApi";

export default function EditDoctorLicenseScreen({ route, navigation }) {
  const { t } = useTranslation();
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
        Alert.alert("Error", t('err_pick_doc'));
      }
    }
  };

  /* ---------------- OPEN PDF ---------------- */
  const openPdf = async (url) => {
    if (!url) return;

    const supported = await Linking.canOpenURL(url);
    if (!supported) {
      Alert.alert("Error", t('cannot_open_doc'));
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
      Alert.alert("Error", err?.error || t('update_failed'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <AppText style={styles.title}>{t('edit_license')}</AppText>

      {/* LICENSE ID */}
      <TextInput
        style={styles.input}
        value={licenseId}
        onChangeText={setLicenseId}
        placeholder={t('license_id')}
        placeholderTextColor="#94A3B8"
      />

      {/* CURRENT DOC */}
      {existingDoc && !newDoc && (
        <TouchableOpacity
          style={styles.pdfBox}
          onPress={() => openPdf(existingDoc)}
        >
          <AppText style={styles.pdfIcon}>📄</AppText>
          <AppText style={styles.pdfText}>{t('view_curr_license')}</AppText>
        </TouchableOpacity>
      )}

      {/* NEW DOC SELECTED */}
      {newDoc && (
        <View style={styles.pdfBox}>
          <AppText style={styles.pdfIcon}>✅</AppText>
          <AppText style={[styles.pdfText, { color: "#1A1C1E" }]}>{newDoc.name}</AppText>
        </View>
      )}

      {/* PICK BUTTON */}
      <TouchableOpacity style={styles.pickBtn} onPress={pickPdf}>
        <AppText style={styles.pickText}>
          {newDoc ? t('change_pdf') : t('update_license_pdf')}
        </AppText>
      </TouchableOpacity>

      {/* SAVE */}
      <TouchableOpacity
        style={[styles.btn, saving && { opacity: 0.7 }]}
        onPress={save}
        disabled={saving}
      >
        {saving ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <AppText style={styles.btnText}>{t('save_changes')}</AppText>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: "#F5F7FA",
    flex: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    marginBottom: 20,
    color: "#1A1C1E",
  },
  input: {
    borderBottomWidth: 1,
    borderColor: "#E2E8F0",
    fontSize: 16,
    marginBottom: 20,
    paddingVertical: 6,
    color: "#1A1C1E",
  },
  pdfBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E2E8F0",
    padding: 14,
    borderRadius: 12,
    marginBottom: 14,
  },
  pdfIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  pdfText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#475569",
  },
  pickBtn: {
    borderWidth: 1,
    borderColor: "#CBD5E1",
    padding: 14,
    borderRadius: 14,
    alignItems: "center",
    marginBottom: 20,
    backgroundColor: "#FFF",
  },
  pickText: {
    fontWeight: "700",
    color: "#1A1C1E",
  },
  btn: {
    backgroundColor: "#1A1C1E",
    padding: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 'auto', // Keeps the button at the bottom
  },
  btnText: {
    color: "#FFF",
    fontWeight: "700",
    fontSize: 16,
  },
});