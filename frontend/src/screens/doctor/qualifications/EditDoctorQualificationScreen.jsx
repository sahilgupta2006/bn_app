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

import { doctorQualificationsApi } from "../../../api/doctorQualificationsApi";
import { uploadApi } from "../../../api/uploadApi";

import { colors } from "../../../theme/colors";
import { theme } from "../../../theme/theme";
import FadeInView from "../../../components/animations/FadeInView";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

export default function EditDoctorQualificationScreen({ route, navigation }) {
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
        Alert.alert("Error", "Failed to pick document");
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
        err?.error || "Failed to update qualification"
      );
    } finally {
      setSaving(false);
    }
  };

  /* ---------------- UI ---------------- */

  return (
    <View style={styles.container}>
      <FadeInView delay={100} style={{flex: 1}}>
        <Text style={[styles.title, theme.fonts.headlineMedium]}>Edit Qualification</Text>

        {/* DEGREE */}
        <TextInput
          style={[styles.input, theme.fonts.bodyLarge]}
          placeholder="Degree / Qualification"
          placeholderTextColor={colors.gray}
          value={form.degree_qualification}
          onChangeText={(v) =>
            setForm({ ...form, degree_qualification: v })
          }
        />

        {/* INSTITUTION */}
        <TextInput
          style={[styles.input, theme.fonts.bodyLarge]}
          placeholder="Institution"
          placeholderTextColor={colors.gray}
          value={form.institution}
          onChangeText={(v) =>
            setForm({ ...form, institution: v })
          }
        />

        {/* CURRENT DOCUMENT */}
        <Text style={[styles.label, theme.fonts.labelLarge]}>Current Document</Text>

        <TouchableOpacity
          style={styles.pdfPreview}
          onPress={() => Linking.openURL(form.proof_document)}
        >
          <Icon name="file-pdf-box" size={24} color={colors.error} style={{marginRight: 10}} />
          <Text style={[styles.pdfText, theme.fonts.bodyMedium]}>View uploaded document</Text>
        </TouchableOpacity>

        {/* PICK NEW DOCUMENT */}
        <TouchableOpacity
          style={styles.replaceBtn}
          onPress={pickDocument}
        >
          <Text style={[styles.replaceText, theme.fonts.labelLarge]}>
            {pickedDoc ? `✅ ${pickedDoc.name}` : "Replace Document"}
          </Text>
        </TouchableOpacity>

        {/* SAVE */}
        <TouchableOpacity
          style={[styles.saveBtn, saving && { opacity: 0.7 }]}
          onPress={saveChanges}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.saveText}>Save Changes</Text>
          )}
        </TouchableOpacity>
      </FadeInView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: 20,
  },
  title: {
    color: colors.textPrimary,
    marginBottom: 20,
  },
  label: {
    color: colors.gray,
    marginTop: 10,
    marginBottom: 6,
  },
  input: {
    borderBottomWidth: 1,
    borderColor: colors.border,
    marginBottom: 20,
    paddingVertical: 6,
    color: colors.textPrimary,
  },
  pdfPreview: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: theme.roundness,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pdfText: {
    color: colors.textPrimary,
  },
  replaceBtn: {
    padding: 14,
    borderRadius: theme.roundness,
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: "center",
    marginBottom: 20,
  },
  replaceText: {
    color: colors.primary,
    fontWeight: "700",
  },
  saveBtn: {
    backgroundColor: colors.primary,
    padding: 16,
    borderRadius: theme.roundness,
    alignItems: "center",
    marginTop: "auto", // Pushes the save button to the bottom
    elevation: 2,
  },
  saveText: {
    color: colors.white,
    fontWeight: "700",
    fontSize: 16,
  },
});
