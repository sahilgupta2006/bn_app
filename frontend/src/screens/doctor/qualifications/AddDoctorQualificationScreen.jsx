import React, { useState } from "react";
import {
  View,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Text,
  Alert,
} from "react-native";
import { doctorQualificationsApi } from "../../../api/doctorQualificationsApi";

export default function AddDoctorQualificationScreen({ navigation }) {
  const [form, setForm] = useState({
    degree_qualification: "",
    institution: "",
    proof_document: "",
  });

  const submit = async () => {
    try {
      await doctorQualificationsApi.create(form);
      navigation.goBack();
    } catch (err) {
      Alert.alert("Error", err?.error || "Failed");
    }
  };

  return (
    <View style={styles.container}>
      <TextInput
        placeholder="Degree"
        style={styles.input}
        onChangeText={(v) =>
          setForm({ ...form, degree_qualification: v })
        }
      />

      <TextInput
        placeholder="Institution"
        style={styles.input}
        onChangeText={(v) => setForm({ ...form, institution: v })}
      />

      <TextInput
        placeholder="Proof Document URL"
        style={styles.input}
        onChangeText={(v) =>
          setForm({ ...form, proof_document: v })
        }
      />

      <TouchableOpacity style={styles.btn} onPress={submit}>
        <Text style={styles.btnText}>Save</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20 },
  input: { borderBottomWidth: 1, marginBottom: 20 },
  btn: {
    backgroundColor: "#1A1C1E",
    padding: 16,
    borderRadius: 14,
    alignItems: "center",
  },
  btnText: { color: "#FFF", fontWeight: "700" },
});
