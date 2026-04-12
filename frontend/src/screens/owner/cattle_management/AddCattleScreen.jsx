import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Alert,
  ScrollView,
} from "react-native";
import { cattleApi } from "../../../api/cattles";
import {
  CATTLE_TYPES,
  COW_BREEDS,
  BUFFALO_BREEDS,
} from "../../../constants/cattleBreeds";

import AppText from "../../../components/AppText";


import { launchImageLibrary } from "react-native-image-picker";
import { uploadApi } from "../../../api/uploadApi";

import DateTimePicker from "@react-native-community/datetimepicker";

const CATTLE_SEX = {
  MALE: "MALE",
  FEMALE: "FEMALE",
};

export default function AddCattleScreen({ navigation }) {
  const [step, setStep] = useState("TAG"); // TAG | CREATE
  const [saving, setSaving] = useState(false);

  const [showDatePicker, setShowDatePicker] = useState(false);

  const [imageMeta, setImageMeta] = useState(null);
  const [tagId, setTagId] = useState("");

  const [name, setName] = useState("");

  const [form, setForm] = useState({
    type: "COW",
    // sex: CATTLE_SEX.FEMALE,
    in_milk: false,
    breed: "",
    cattle_name: "",
    dob: "",
  });

  const loadImage = async () => {
    const options = {
      quality: 1,
      mediaType: 'photo'
    };

    const response = await launchImageLibrary(options);

    if (response.error) {
      Alert.alert("Error while picking the image", response.error);
    } else if (!response.didCancel) {
      const meta = response.assets?.[0];
      setImageMeta(meta);
    }
  };

  const uploadImage = async () => {
    if (!imageMeta) Alert.alert("Image not selected for upload");

    try {
      const result = await uploadApi.uploadCattlePhoto(imageMeta);
      
      return result.photo_url;
    } catch (error) {
      return Alert.alert("Error uploading the picture", error.error || "Could not reach the server");
    }


  };
 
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

  const formatDate = (date) => {
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const dd = String(date.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  };


  const onDateChange = (_, selectedDate) => {
    setShowDatePicker(false);

    if (!selectedDate) return;

    setForm({
      ...form,
      dob: formatDate(selectedDate),
    });
  };


  /* ---------------- STEP 2: CREATE & OWN ---------------- */

  const createCattle = async () => {
    let photo;
    try {
      photo = await uploadImage();

      if (!photo) throw Error("IMAGE_NOT_UPLOADED");
    } catch (error) {
      Alert.alert("Error creating cattle record", (typeof error === "string" && error) || 
      (typeof error.message === "string" && error.message) || 
      (typeof error.error === "string" && error.error) || 
        "UNKOWN_ERROR");
    }
    

    const { type, breed, dob, in_milk, cattle_name } = form;

    if (!photo || !dob || !breed || !type) {
      return Alert.alert(
        "Missing Information",
        "Please fill all required fields"
      );
    }

    setSaving(true);
    try {
      await cattleApi.ownCattle(tagId.trim(), {
        type,
        breed,
        dob,
        photo,
        in_milk,
        cattle_name
      });

      Alert.alert("Success", "Cattle created & added to your herd");
      navigation.goBack();
    } catch (err) {
      Alert.alert("Error", err.message || err.error || "Failed to create cattle");
    } finally {
      setSaving(false);
    }
  };

  /* ---------------- UI COMPONENTS ---------------- */

  const Radio = ({ label, selected, onPress }) => (
    <TouchableOpacity style={styles.radio} onPress={onPress}>
      <View style={[styles.radioDot, selected && styles.radioDotActive]} />
      <AppText style={styles.radioLabel}>{label}</AppText>
    </TouchableOpacity>
  );

  /* ---------------- RENDER ---------------- */

  return (
    <ScrollView style={styles.container}>
      <AppText style={styles.title}>Add Cattle</AppText>

      {/* -------- TAG STEP -------- */}
      {step === "TAG" && (
        <>
          <AppText style={styles.label}>Tag ID *</AppText>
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
              <AppText style={styles.submitText}>Check Tag</AppText>
            )}
          </TouchableOpacity>
        </>
      )}

      {/* -------- CREATE STEP -------- */}
      {step === "CREATE" && (
        <>
          <AppText style={[styles.sectionTitle, {marginTop: 0}]}>Create New Cattle</AppText>

          <AppText style={styles.label}>Cattle Name (optional)</AppText>
          <TextInput
            style={styles.input}
            placeholder="Enter cattle name"
            placeholderTextColor="#94A3B8"
            value={form.cattle_name}
            onChangeText={(v) => setForm((p) => {return {...p, cattle_name: v}})}
          />

          {/* PHOTO */}
          <AppText style={styles.label}>Photo URL *</AppText>
          
          <TouchableOpacity 
          style={styles.imageWrapper}
          onPress={() => loadImage()}
          >
            {imageMeta && imageMeta.uri ? (<Image source={{uri: imageMeta.uri}} style={styles.image}/>): 
            (<Image source={require("../../../assets/photo_not_loaded_placeholder.jpg")} style={styles.image}/>)}
          </TouchableOpacity>

          {/* TYPE */}
          <AppText style={styles.label}>Type *</AppText>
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
                <AppText
                  style={
                    form.type === t && styles.chipTextActive
                  }
                >
                  {t}
                </AppText>
              </TouchableOpacity>
            ))}
          </View>

          {/* SEX
          <AppText style={styles.label}>Sex *</AppText>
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
          </View> */}

          {/* IN MILK */}
          <AppText style={styles.label}>In Milk *</AppText>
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
          <AppText style={styles.label}>Date of Birth *</AppText>
          <TouchableOpacity
            style={styles.dateInput}
            onPress={() => setShowDatePicker(true)}
          >
            <AppText
              style={[
                styles.dateText,
                !form.dob && { color: "#94A3B8" },
              ]}
            >
              {form.dob || "Select date"}
            </AppText>
          </TouchableOpacity>

          {/* BREED */}
          <AppText style={styles.label}>Breed *</AppText>
          {breeds.map((b) => (
            <TouchableOpacity
              key={b}
              style={[
                styles.breedItem,
                form.breed === b && styles.breedActive,
              ]}
              onPress={() => setForm({ ...form, breed: b })}
            >
              <AppText>{b}</AppText>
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
              <AppText style={styles.submitText}>Create Cattle</AppText>
            )}
          </TouchableOpacity>
        </>
      )}

      {showDatePicker && (
        <DateTimePicker
          value={form.dob ? new Date(form.dob) : new Date()}
          mode="date"
          display="default"
          maximumDate={new Date()}
          onChange={onDateChange}
        />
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

  imageWrapper: {
    width: "100%",
    aspectRatio: 4 / 3,   // 👈 controls height safely
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#E2E8F0",
    marginTop: 10,
  },

  image: {
    width: "100%",
    height: "100%",
  },

  dateInput: {
    borderBottomWidth: 1,
    borderColor: "#E2E8F0",
    paddingVertical: 12,
  },

  dateText: {
    fontSize: 16,
    color: "#1A1C1E",
  },


});
