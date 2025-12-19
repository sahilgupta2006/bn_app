import React, { useState } from "react";
import {
  View,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Text,
  Alert,
} from "react-native";
import { doctorLicensesApi } from "../../../api/doctorLicensesApi";

export default function EditDoctorLicenseScreen({ route, navigation }) {
  const { license } = route.params;

  const [form, setForm] = useState({
    license_id: license.license_id,
    license_photo: license.license_photo,
  });

  const save = async () => {
    try {
      await doctorLicensesApi.update(license.type, form);
      navigation.goBack();
    } catch (err) {
      Alert.alert("Error", err?.error || "Update failed");
    }
  };

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.input}
        value={form.license_id}
        onChangeText={(v) => setForm({ ...form, license_id: v })}
      />

      <TextInput
        style={styles.input}
        value={form.license_photo}
        onChangeText={(v) => setForm({ ...form, license_photo: v })}
      />

      <TouchableOpacity style={styles.btn} onPress={save}>
        <Text style={styles.btnText}>Save Changes</Text>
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
