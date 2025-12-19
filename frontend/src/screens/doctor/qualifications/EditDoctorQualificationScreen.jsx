import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from "react-native";
import { doctorQualificationsApi } from "../../../api/doctorQualificationsApi";

export default function EditDoctorQualificationScreen({ route, navigation }) {
  const { qualification } = route.params;

  const [form, setForm] = useState({
    degree_qualification: qualification.degree_qualification || "",
    institution: qualification.institution || "",
    proof_document: qualification.proof_document || "",
  });

  const [saving, setSaving] = useState(false);

  const saveChanges = async () => {
    try {
      setSaving(true);

      await doctorQualificationsApi.update(
        qualification.id,
        form
      );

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

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Edit Qualification</Text>

      <TextInput
        style={styles.input}
        placeholder="Degree / Qualification"
        value={form.degree_qualification}
        onChangeText={(v) =>
          setForm({ ...form, degree_qualification: v })
        }
      />

      <TextInput
        style={styles.input}
        placeholder="Institution"
        value={form.institution}
        onChangeText={(v) =>
          setForm({ ...form, institution: v })
        }
      />

      <TextInput
        style={styles.input}
        placeholder="Proof Document URL"
        value={form.proof_document}
        onChangeText={(v) =>
          setForm({ ...form, proof_document: v })
        }
      />

      <TouchableOpacity
        style={styles.saveBtn}
        onPress={saveChanges}
        disabled={saving}
      >
        <Text style={styles.saveText}>
          {saving ? "Saving..." : "Save Changes"}
        </Text>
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
  },

  input: {
    borderBottomWidth: 1,
    borderColor: "#E2E8F0",
    fontSize: 16,
    marginBottom: 20,
    paddingVertical: 6,
  },

  saveBtn: {
    backgroundColor: "#1A1C1E",
    padding: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 10,
  },

  saveText: {
    color: "#FFF",
    fontWeight: "700",
    fontSize: 16,
  },
});
