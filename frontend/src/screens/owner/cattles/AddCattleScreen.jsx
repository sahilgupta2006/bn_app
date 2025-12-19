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
  CATTLE_TYPES,
  COW_BREEDS,
  BUFFALO_BREEDS,
} from "../../../constants/cattleBreeds";

const CATTLE_SEX = {
  MALE: "MALE",
  FEMALE: "FEMALE",
};

export default function AddCattleScreen({ navigation }) {
  const [step, setStep] = useState("TAG"); // TAG | CREATE
  const [saving, setSaving] = useState(false);

  const [tagId, setTagId] = useState("");

  const [form, setForm] = useState({
    type: "COW",
    sex: CATTLE_SEX.FEMALE,
    in_milk: false,
    breed: "",
    dob: "",
    photo: "",
  });

  const breeds =
    form.type === "COW" ? COW_BREEDS : BUFFALO_BREEDS;

  /* ---------------- STEP 1: CHECK TAG ---------------- */

  const checkTag = async () => {
    if (!tagId.trim()) {
      return Alert.alert("Error", "Tag ID is required");
    }

    setSaving(true);
    try {
      await cattleApi.ownCattle(tagId.trim(), {});
      Alert.alert("Success", "Cattle added to your herd");
      navigation.goBack();
    } catch (err) {
      if (err.error === "MISSING_REQUIRED_FIELDS_FOR_CATTLE") {
        Alert.alert(
          "Cattle not found",
          "No cattle exists with this Tag ID. Please create a new cattle record."
        );
        setStep("CREATE");
      } else {
        Alert.alert("Error", err.error || "Failed");
      }
    } finally {
      setSaving(false);
    }
  };

  /* ---------------- STEP 2: CREATE & OWN ---------------- */

  const createCattle = async () => {
    const { type, sex, breed, dob, photo, in_milk } = form;

    if (!photo || !dob || !sex || !breed || !type) {
      return Alert.alert(
        "Missing Information",
        "Please fill all required fields"
      );
    }

    setSaving(true);
    try {
      await cattleApi.ownCattle(tagId.trim(), {
        type,
        sex,
        breed,
        dob,
        photo,
        in_milk,
      });

      Alert.alert("Success", "Cattle created & added to your herd");
      navigation.goBack();
    } catch (err) {
      Alert.alert("Error", err.error || "Failed to create cattle");
    } finally {
      setSaving(false);
    }
  };

  /* ---------------- UI COMPONENTS ---------------- */

  const Radio = ({ label, selected, onPress }) => (
    <TouchableOpacity style={styles.radio} onPress={onPress}>
      <View style={[styles.radioDot, selected && styles.radioDotActive]} />
      <Text style={styles.radioLabel}>{label}</Text>
    </TouchableOpacity>
  );

  /* ---------------- RENDER ---------------- */

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Add Cattle</Text>

      {/* -------- TAG STEP -------- */}
      {step === "TAG" && (
        <>
          <Text style={styles.label}>Tag ID *</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter cattle tag ID"
            placeholderTextColor="#94A3B8"
            value={tagId}
            onChangeText={setTagId}
          />

          <TouchableOpacity
            style={styles.submitBtn}
            onPress={checkTag}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.submitText}>Check Tag</Text>
            )}
          </TouchableOpacity>
        </>
      )}

      {/* -------- CREATE STEP -------- */}
      {step === "CREATE" && (
        <>
          <Text style={styles.sectionTitle}>Create New Cattle</Text>

          {/* PHOTO */}
          <Text style={styles.label}>Photo URL *</Text>
          <TextInput
            style={styles.input}
            placeholder="https://..."
            placeholderTextColor="#94A3B8"
            value={form.photo}
            onChangeText={(v) => setForm({ ...form, photo: v })}
          />

          {/* TYPE */}
          <Text style={styles.label}>Type *</Text>
          <View style={styles.row}>
            {Object.values(CATTLE_TYPES).map((t) => (
              <TouchableOpacity
                key={t}
                style={[
                  styles.chip,
                  form.type === t && styles.chipActive,
                ]}
                onPress={() =>
                  setForm({ ...form, type: t, breed: "" })
                }
              >
                <Text
                  style={
                    form.type === t && styles.chipTextActive
                  }
                >
                  {t}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* SEX */}
          <Text style={styles.label}>Sex *</Text>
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
          <Text style={styles.label}>In Milk *</Text>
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
          <Text style={styles.label}>Date of Birth *</Text>
          <TextInput
            style={styles.input}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#94A3B8"
            value={form.dob}
            onChangeText={(v) => setForm({ ...form, dob: v })}
          />

          {/* BREED */}
          <Text style={styles.label}>Breed *</Text>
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

          {/* SUBMIT */}
          <TouchableOpacity
            style={styles.submitBtn}
            onPress={createCattle}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.submitText}>Create Cattle</Text>
            )}
          </TouchableOpacity>
        </>
      )}
    </ScrollView>
  );
}

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F7FA", padding: 20 },
  title: { fontSize: 24, fontWeight: "800", marginBottom: 20 },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    marginVertical: 20,
  },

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
    flexWrap: "wrap",
    gap: 15,
    marginTop: 10,
  },

  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: "#E2E8F0",
  },
  chipActive: { backgroundColor: "#1A1C1E" },
  chipTextActive: { color: "#FFF", fontWeight: "700" },

  radio: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 20,
  },
  radioDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "#1A1C1E",
    marginRight: 8,
  },
  radioDotActive: { backgroundColor: "#1A1C1E" },
  radioLabel: { fontSize: 14 },

  breedItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: "#E2E8F0",
  },
  breedActive: { backgroundColor: "#E2E8F0" },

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
