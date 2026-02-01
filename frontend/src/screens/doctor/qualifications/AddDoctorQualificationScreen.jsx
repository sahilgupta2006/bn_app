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
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

// 1. Updated Import
import { pick, isCancel, types } from "@react-native-documents/picker"; 
import { doctorQualificationsApi } from "../../../api/doctorQualificationsApi";
import { uploadApi } from "../../../api/uploadApi";

import { colors } from "../../../theme/colors";
import { theme } from "../../../theme/theme";
import FadeInView from "../../../components/animations/FadeInView";

export default function AddDoctorQualificationScreen({ navigation }) {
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
        "Upload failed",
        err?.message || "Unable to upload document"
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
        "Missing Information",
        "Please fill all fields and upload the document"
      );
    }

    try {
      await doctorQualificationsApi.create(form);
      navigation.goBack();
    } catch (err) {
      Alert.alert("Error", err?.error || "Failed");
    }
  };

  return (
    <FadeInView style={styles.container}>
      <TextInput
        placeholder="Degree"
        placeholderTextColor={colors.gray}
        style={styles.input}
        value={form.degree_qualification}
        onChangeText={(v) => setForm({ ...form, degree_qualification: v })}
      />

      <TextInput
        placeholder="Institution"
        placeholderTextColor={colors.gray}
        style={styles.input}
        value={form.institution}
        onChangeText={(v) => setForm({ ...form, institution: v })}
      />

      <Text style={styles.label}>Proof Document (PDF)</Text>

      <TouchableOpacity
        style={styles.docBox}
        onPress={
          form.proof_document
            ? () => Linking.openURL(form.proof_document)
            : pickAndUploadPdf
        }
        disabled={uploading}
      >
        {uploading ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <View style={{flexDirection: 'row', alignItems: 'center'}}>
            <Icon 
              name={form.proof_document ? "file-check" : "cloud-upload"} 
              size={24} 
              color={form.proof_document ? colors.primary : colors.gray}
              style={{marginRight: 10}}
            />
            <Text style={[styles.docText, form.proof_document && {color: colors.primary}]}>
              {form.proof_document
                ? "View uploaded document"
                : "Upload PDF document"}
            </Text>
          </View>
        )}
      </TouchableOpacity>

      <TouchableOpacity style={styles.btn} onPress={submit}>
        <Text style={styles.btnText}>Save</Text>
      </TouchableOpacity>
    </FadeInView>
  );
}

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: colors.background,
    flex: 1,
  },

  input: {
    borderBottomWidth: 1,
    borderColor: colors.border,
    marginBottom: 20,
    paddingVertical: 6,
    fontSize: 16,
    color: colors.textPrimary,
  },

  label: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.gray,
    marginBottom: 6,
  },

  docBox: {
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    borderRadius: 12,
    backgroundColor: colors.surface,
    marginBottom: 30,
    alignItems: "center",
    borderStyle: 'dashed',
  },

  docText: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.textPrimary,
  },

  btn: {
    backgroundColor: colors.primary,
    padding: 16,
    borderRadius: theme.roundness,
    alignItems: "center",
  },

  btnText: {
    color: colors.white,
    fontWeight: "700",
  },
});
