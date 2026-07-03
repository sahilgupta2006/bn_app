import React, { useState } from "react";
import {
  View,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Text,
  Alert,
  ActivityIndicator,
} from "react-native";

import AppText from "../../../components/AppText";
import { openAuthenticatedUrl } from "../../../utils/linking";

// 1. Updated Import
import { pick, isCancel, types } from "@react-native-documents/picker"; 
import { doctorQualificationsApi } from "../../../api/doctorQualificationsApi";
import { uploadApi } from "../../../api/uploadApi";
import { useTranslation } from "react-i18next";

export default function AddDoctorQualificationScreen({ navigation }) {
  const { t } = useTranslation();
  const [form, setForm] = useState({
    degree_qualification: "",
    institution: "",
    proof_document: "", 
  });

  const [uploading, setUploading] = useState(false);

  /* ---------------- PICK & UPLOAD PDF ---------------- */

  const pickAndUploadPdf = async () => {
    try {
      // 2. Use 'pick' instead of 'pickSingle'
      // It returns an array, so we destructure the first element [doc]
      const [doc] = await pick({
        type: [types.pdf],
      });

      setUploading(true);

      // 3. Upload exactly as before (the 'doc' object structure is compatible)
      const res = await uploadApi.uploadQualificationDoc(doc);

      setForm((prev) => ({
        ...prev,
        proof_document: res.doc_url,
      }));
    } catch (err) {
      // 4. Updated cancel check
      if (isCancel(err)) return;

      Alert.alert(
        t('upload_failed_title'),
        err?.message || t('unable_upload_doc')
      );
    } finally {
      setUploading(false);
    }
  };

  /* ---------------- SUBMIT (No changes needed) ---------------- */
  const submit = async () => {
    const { degree_qualification, institution, proof_document } = form;

    if (!degree_qualification || !institution || !proof_document) {
      return Alert.alert(
        t('missing_info'),
        t('fill_fields_doc')
      );
    }

    try {
      await doctorQualificationsApi.create(form);
      navigation.goBack();
    } catch (err) {
      Alert.alert("Error", err?.error || t('failed'));
    }
  };

  return (
    <View style={styles.container}>
      <TextInput
        placeholder={t('degree')}
        placeholderTextColor={"gray"}
        style={styles.input}
        value={form.degree_qualification}
        onChangeText={(v) => setForm({ ...form, degree_qualification: v })}
      />

      <TextInput
        placeholder={t('institution')}
        placeholderTextColor={"gray"}
        style={styles.input}
        value={form.institution}
        onChangeText={(v) => setForm({ ...form, institution: v })}
      />

      <AppText style={styles.label}>{t('proof_document')}</AppText>

      <TouchableOpacity
        style={styles.docBox}
        onPress={
          form.proof_document
            ? () => openAuthenticatedUrl(form.proof_document)
            : pickAndUploadPdf
        }
        disabled={uploading}
      >
        {uploading ? (
          <ActivityIndicator />
        ) : (
          <AppText style={styles.docText}>
            {form.proof_document
              ? t('view_uploaded_doc')
              : t('upload_pdf_doc')}
          </AppText>
        )}
      </TouchableOpacity>

      <TouchableOpacity style={styles.btn} onPress={submit}>
        <AppText style={styles.btnText}>{t('save')}</AppText>
      </TouchableOpacity>
    </View>
  );
}

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: "#F5F7FA",
    flex: 1,
  },

  input: {
    borderBottomWidth: 1,
    borderColor: "#E2E8F0",
    marginBottom: 20,
    paddingVertical: 6,
    fontSize: 16,
  },

  label: {
    fontSize: 12,
    fontWeight: "700",
    color: "#6C727A",
    marginBottom: 6,
  },

  docBox: {
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#FFF",
    marginBottom: 30,
    alignItems: "center",
  },

  docText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1A1C1E",
  },

  btn: {
    backgroundColor: "#1A1C1E",
    padding: 16,
    borderRadius: 14,
    alignItems: "center",
  },

  btnText: {
    color: "#FFF",
    fontWeight: "700",
  },
});
