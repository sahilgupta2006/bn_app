import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
} from "react-native";
import { cattleApi } from "../../../api/cattles";
import {
  COW_BREEDS,
  BUFFALO_BREEDS,
} from "../../../constants/cattleBreeds";

const CATTLE_SEX = {
  MALE: "MALE",
  FEMALE: "FEMALE",
};

export default function EditCattleScreen({ route, navigation }) {
  const { tag_id, cattle } = route.params;

  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    photo: cattle.photo || "",
    dob: cattle.dob || "",
    sex: cattle.sex,
    breed: cattle.breed,
    in_milk: cattle.in_milk,
  });

  const breeds =
    cattle.type === "BUFFALO" ? BUFFALO_BREEDS : COW_BREEDS;

  const saveChanges = async () => {
    setSaving(true);
    try {
      await cattleApi.updateCattle(tag_id, form);
      Alert.alert("Success", "Cattle updated");
      navigation.goBack();
    } catch (err) {
      Alert.alert("Error", err.error || "Failed to update cattle");
    } finally {
      setSaving(false);
    }
  };

  const Radio = ({ label, selected, onPress }) => (
    <TouchableOpacity style={styles.radio} onPress={onPress}>
      <View style={[styles.radioDot, selected && styles.radioDotActive]} />
      <Text style={styles.radioLabel}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Edit Cattle</Text>
      <Text style={styles.sub}>Tag ID: {tag_id}</Text>

      {/* PHOTO */}
      <Text style={styles.label}>Photo URL</Text>
      <TextInput
        style={styles.input}
        value={form.photo}
        onChangeText={(v) => setForm({ ...form, photo: v })}
        placeholder="https://..."
        placeholderTextColor="#94A3B8"
      />

      {/* SEX */}
      <Text style={styles.label}>Sex</Text>
      <View style={styles.row}>
        <Radio
          label="Female"
          selected={form.sex === CATTLE_SEX.FEMALE}
          onPress={() =>
            setForm({ ...form, sex: CATTLE_SEX.FEMALE })
          }
        />
        <Radio
          label="Male"
          selected={form.sex === CATTLE_SEX.MALE}
          onPress={() =>
            setForm({ ...form, sex: CATTLE_SEX.MALE })
          }
        />
      </View>

      {/* IN MILK */}
      <Text style={styles.label}>In Milk</Text>
      <View style={styles.row}>
        <Radio
          label="Yes"
          selected={form.in_milk === true}
          onPress={() => setForm({ ...form, in_milk: true })}
        />
        <Radio
          label="No"
          selected={form.in_milk === false}
          onPress={() => setForm({ ...form, in_milk: false })}
        />
      </View>

      {/* DOB */}
      <Text style={styles.label}>Date of Birth</Text>
      <TextInput
        style={styles.input}
        value={form.dob}
        onChangeText={(v) => setForm({ ...form, dob: v })}
        placeholder="YYYY-MM-DD"
        placeholderTextColor="#94A3B8"
      />

      {/* BREED */}
      <Text style={styles.label}>Breed</Text>
      {breeds.map((b) => (
        <TouchableOpacity
          key={b}
          style={[
            styles.breedItem,
            form.breed === b && styles.breedActive,
          ]}
          onPress={() => setForm({ ...form, breed: b })}
        >
          <Text>{b}</Text>
        </TouchableOpacity>
      ))}

      {/* SAVE */}
      <TouchableOpacity
        style={styles.submitBtn}
        onPress={saveChanges}
        disabled={saving}
      >
        {saving ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <Text style={styles.submitText}>Save Changes</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F7FA", padding: 20 },
  title: { fontSize: 24, fontWeight: "800" },
  sub: { color: "#6C727A", marginBottom: 20 },

  label: {
    fontSize: 12,
    fontWeight: "700",
    color: "#6C727A",
    marginTop: 20,
  },

  input: {
    borderBottomWidth: 1,
    borderColor: "#E2E8F0",
    fontSize: 16,
    paddingVertical: 6,
    color: "#1A1C1E",
  },

  row: {
    flexDirection: "row",
    gap: 20,
    marginTop: 10,
  },

  radio: {
    flexDirection: "row",
    alignItems: "center",
  },
  radioDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "#1A1C1E",
    marginRight: 8,
  },
  radioDotActive: {
    backgroundColor: "#1A1C1E",
  },

  breedItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: "#E2E8F0",
  },
  breedActive: {
    backgroundColor: "#E2E8F0",
  },

  submitBtn: {
    backgroundColor: "#1A1C1E",
    padding: 18,
    borderRadius: 16,
    alignItems: "center",
    marginTop: 40,
  },
  submitText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "700",
  },
});
