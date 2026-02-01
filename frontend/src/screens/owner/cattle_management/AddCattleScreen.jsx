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

import { launchImageLibrary } from "react-native-image-picker";
import { uploadApi } from "../../../api/uploadApi";

import DateTimePicker from "@react-native-community/datetimepicker";
import { colors } from "../../../theme/colors";
import { theme } from "../../../theme/theme";
import FadeInView from "../../../components/animations/FadeInView";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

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

  const [form, setForm] = useState({
    type: "COW",
    sex: CATTLE_SEX.FEMALE,
    in_milk: false,
    breed: "",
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
      return Alert.alert("Error uploading the picture", error.error || "UNKNOWN_ERROR");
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
    

    const { type, sex, breed, dob, in_milk } = form;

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
      Alert.alert("Error", err || err.error || "Failed to create cattle");
    } finally {
      setSaving(false);
    }
  };

  /* ---------------- UI COMPONENTS ---------------- */

  const Radio = ({ label, selected, onPress }) => (
    <TouchableOpacity style={styles.radio} onPress={onPress}>
      <View style={[styles.radioDot, selected && styles.radioDotActive]} />
      <Text style={[styles.radioLabel, theme.fonts.bodyMedium]}>{label}</Text>
    </TouchableOpacity>
  );

  /* ---------------- RENDER ---------------- */

  return (
    <ScrollView style={styles.container}>
      <FadeInView delay={100}>
        <Text style={[styles.title, theme.fonts.headlineMedium]}>Add Cattle</Text>
      </FadeInView>

      {/* -------- TAG STEP -------- */}
      {step === "TAG" && (
        <FadeInView delay={200}>
          <Text style={[styles.label, theme.fonts.labelLarge]}>Tag ID *</Text>
          <TextInput
            style={[styles.input, theme.fonts.bodyLarge]}
            placeholder="Enter cattle tag ID"
            placeholderTextColor={colors.gray}
            value={tagId}
            onChangeText={setTagId}
          />

          <TouchableOpacity
            style={styles.submitBtn}
            onPress={checkTag}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.submitText}>Check Tag</Text>
            )}
          </TouchableOpacity>
        </FadeInView>
      )}

      {/* -------- CREATE STEP -------- */}
      {step === "CREATE" && (
        <FadeInView delay={200}>
          <Text style={[styles.sectionTitle, theme.fonts.titleLarge]}>Create New Cattle</Text>

          {/* PHOTO */}
          <Text style={[styles.label, theme.fonts.labelLarge]}>Photo URL *</Text>
          
          <TouchableOpacity 
          style={styles.imageWrapper}
          onPress={() => loadImage()}
          >
            {imageMeta && imageMeta.uri ? (<Image source={{uri: imageMeta.uri}} style={styles.image}/>): 
            (
              <View style={styles.placeholderContainer}>
                 <Icon name="camera-plus" size={40} color={colors.primary} />
                 <Text style={{color: colors.primary, marginTop: 5}}>Tap to add photo</Text>
              </View>
            )}
          </TouchableOpacity>

          {/* TYPE */}
          <Text style={[styles.label, theme.fonts.labelLarge]}>Type *</Text>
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
                  style={[
                    theme.fonts.labelLarge,
                    form.type === t ? styles.chipTextActive : {color: colors.textPrimary}
                  ]}
                >
                  {t}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* SEX */}
          <Text style={[styles.label, theme.fonts.labelLarge]}>Sex *</Text>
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
          <Text style={[styles.label, theme.fonts.labelLarge]}>In Milk *</Text>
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
          <Text style={[styles.label, theme.fonts.labelLarge]}>Date of Birth *</Text>
          <TouchableOpacity
            style={styles.dateInput}
            onPress={() => setShowDatePicker(true)}
          >
            <Text
              style={[
                styles.dateText,
                theme.fonts.bodyLarge,
                !form.dob && { color: colors.gray },
              ]}
            >
              {form.dob || "Select date"}
            </Text>
          </TouchableOpacity>

          {/* BREED */}
          <Text style={[styles.label, theme.fonts.labelLarge]}>Breed *</Text>
          <View style={{marginTop: 10}}>
          {breeds.map((b) => (
            <TouchableOpacity
              key={b}
              style={[
                styles.breedItem,
                form.breed === b && styles.breedActive,
              ]}
              onPress={() => setForm({ ...form, breed: b })}
            >
              <Text style={[theme.fonts.bodyMedium, {color: colors.textPrimary}]}>{b}</Text>
              {form.breed === b && <Icon name="check" size={20} color={colors.primary} />}
            </TouchableOpacity>
          ))}
          </View>

          {/* SUBMIT */}
          <TouchableOpacity
            style={styles.submitBtn}
            onPress={createCattle}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.submitText}>Create Cattle</Text>
            )}
          </TouchableOpacity>
        </FadeInView>
      )}

      {showDatePicker && (
        <DateTimePicker
          value={form.dob ? new Date(form.dob) : new Date()}
          mode="date"
          display="default"
          maximumDate={new Date()}
          onChange={onDateChange}
          themeVariant="light"
        />
      )}

      <View style={{height: 40}} />
    </ScrollView>
  );
}

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 20 },
  title: { color: colors.textPrimary, marginBottom: 20 },
  sectionTitle: {
    color: colors.textPrimary,
    marginVertical: 20,
  },

  label: {
    color: colors.gray,
    marginTop: 20,
  },

  input: {
    borderBottomWidth: 1,
    borderColor: colors.border,
    paddingVertical: 6,
    color: colors.textPrimary,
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
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipTextActive: { color: colors.white, fontWeight: "700" },

  radio: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 20,
  },
  radioDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.textPrimary,
    marginRight: 8,
  },
  radioDotActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  radioLabel: { color: colors.textPrimary },

  breedItem: {
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  breedActive: { backgroundColor: colors.primary + "10" },

  submitBtn: {
    backgroundColor: colors.primary,
    padding: 18,
    borderRadius: theme.roundness,
    alignItems: "center",
    marginTop: 40,
    elevation: 2,
  },
  submitText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: "700",
  },

  imageWrapper: {
    width: "100%",
    aspectRatio: 4 / 3,   // 👈 controls height safely
    borderRadius: theme.roundness,
    overflow: "hidden",
    backgroundColor: colors.surface,
    marginTop: 10,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },

  placeholderContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },

  image: {
    width: "100%",
    height: "100%",
  },

  dateInput: {
    borderBottomWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
  },

  dateText: {
    fontSize: 16,
    color: colors.textPrimary,
  },
});
