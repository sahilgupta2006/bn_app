import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Linking,
  ActivityIndicator,
} from "react-native";

// 1. Updated Imports
import { pick, isCancel, types } from "@react-native-documents/picker";
import AppText from "../../../components/AppText";
import { useTranslation } from "react-i18next";
import { openAuthenticatedUrl } from "../../../utils/linking";

import { doctorQualificationsApi } from "../../../api/doctorQualificationsApi";
import { uploadApi } from "../../../api/uploadApi";

export default function EditDoctorQualificationScreen({ route, navigation }) {
  const { t } = useTranslation();
  const { qualification } = route.params;

  const [saving, setSaving] = useState(false);

  // existing + editable fields
  const [form, setForm] = useState({
    degree_qualification: qualification.degree_qualification || "",
    institution: qualification.institution || "",
    proof_document: qualification.proof_document || "",
  });

  // new picked PDF (optional)
  const [pickedDoc, setPickedDoc] = useState(null);

  /* ---------------- PICK NEW PDF ---------------- */

  const pickDocument = async () => {
    try {
      // 2. Use 'pick' and destructure the first element
      const [res] = await pick({
        type: [types.pdf],
      });

      setPickedDoc(res);
    } catch (err) {
      // 3. Updated cancel check
      if (!isCancel(err)) {
        Alert.alert("Error", t('err_pick_doc'));
      }
    }
  };

  /* ---------------- SAVE ---------------- */

  const saveChanges = async () => {
    try {
      setSaving(true);

      let finalDocUrl = form.proof_document;

      // ONLY upload if user picked a new file
      if (pickedDoc) {
        const uploadRes = await uploadApi.uploadQualificationDoc(
          pickedDoc
        );
        finalDocUrl = uploadRes.doc_url;
      }

      await doctorQualificationsApi.update(qualification.id, {
        degree_qualification: form.degree_qualification,
        institution: form.institution,
        proof_document: finalDocUrl,
      });

      navigation.goBack();
    } catch (err) {
      Alert.alert(
        "Error",
        err?.error || t('failed_upd_qual')
      );
    } finally {
      setSaving(false);
    }
  };

  /* ---------------- UI ---------------- */

  return (
    <View style={styles.container}>
      <AppText style={styles.title}>{t('edit_qualification')}</AppText>

      {/* DEGREE */}
      <TextInput
        style={styles.input}
        placeholder={t('degree_placeholder')}
        placeholderTextColor="#94A3B8"
        value={form.degree_qualification}
        onChangeText={(v) =>
          setForm({ ...form, degree_qualification: v })
        }
      />

      {/* INSTITUTION */}
      <TextInput
        style={styles.input}
        placeholder={t('institution')}
        placeholderTextColor="#94A3B8"
        value={form.institution}
        onChangeText={(v) =>
          setForm({ ...form, institution: v })
        }
      />

      {/* CURRENT DOCUMENT */}
      <AppText style={styles.label}>{t('current_document')}</AppText>

      <TouchableOpacity
        style={styles.pdfPreview}
        onPress={() => openAuthenticatedUrl(form.proof_document)}
      >
        <AppText style={styles.pdfIcon}>📄</AppText>
        <AppText style={styles.pdfText}>{t('view_uploaded_doc_simple')}</AppText>
      </TouchableOpacity>

      {/* PICK NEW DOCUMENT */}
      <TouchableOpacity
        style={styles.replaceBtn}
        onPress={pickDocument}
      >
        <AppText style={styles.replaceText}>
          {pickedDoc ? `✅ ${pickedDoc.name}` : t('replace_document')}
        </AppText>
      </TouchableOpacity>

      {/* SAVE */}
      <TouchableOpacity
        style={[styles.saveBtn, saving && { opacity: 0.7 }]}
        onPress={saveChanges}
        disabled={saving}
      >
        {saving ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <AppText style={styles.saveText}>{t('save_changes')}</AppText>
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
    marginTop: 10,
    marginBottom: 6,
  },
  input: {
    borderBottomWidth: 1,
    borderColor: "#E2E8F0",
    fontSize: 16,
    marginBottom: 20,
    paddingVertical: 6,
    color: "#1A1C1E",
  },
  pdfPreview: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF",
    padding: 14,
    borderRadius: 14,
    marginBottom: 14,
  },
  pdfIcon: {
    fontSize: 20,
    marginRight: 10,
  },
  pdfText: {
    fontWeight: "600",
    color: "#1A1C1E",
  },
  replaceBtn: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#1A1C1E",
    alignItems: "center",
    marginBottom: 20,
  },
  replaceText: {
    fontWeight: "700",
    color: "#1A1C1E",
  },
  saveBtn: {
    backgroundColor: "#1A1C1E",
    padding: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: "auto", // Pushes the save button to the bottom
  },
  saveText: {
    color: "#FFF",
    fontWeight: "700",
    fontSize: 16,
  },
});