import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from "react-native";
import { doctorLicensesApi } from "../../../api/doctorLicensesApi";

export default function AddDoctorLicenseScreen({ navigation }) {
  const [form, setForm] = useState({
    license_id: "",
    license_photo: "",
    type: "VD",
  });

  const submit = async () => {
    try {
      await doctorLicensesApi.create(form);
      navigation.goBack();
    } catch (err) {
      Alert.alert("Error", err?.error || "Failed to add license");
    }
  };

  return (
    <View style={styles.container}>
      <TextInput
        placeholder="License ID"
        style={styles.input}
        onChangeText={(v) => setForm({ ...form, license_id: v })}
      />

      <TextInput
        placeholder="License Photo URL"
        style={styles.input}
        onChangeText={(v) => setForm({ ...form, license_photo: v })}
      />

      <TextInput
        placeholder="Type (VD / AIT / VP)"
        style={styles.input}
        onChangeText={(v) => setForm({ ...form, type: v })}
      />

      <TouchableOpacity style={styles.btn} onPress={submit}>
        <Text style={styles.btnText}>Save</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20 },
  input: {
    borderBottomWidth: 1,
    marginBottom: 20,
    fontSize: 16,
  },
  btn: {
    backgroundColor: "#1A1C1E",
    padding: 16,
    borderRadius: 14,
    alignItems: "center",
  },
  btnText: { color: "#FFF", fontWeight: "700" },
});
