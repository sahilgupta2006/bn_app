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

import { launchImageLibrary } from "react-native-image-picker";
import { cattleApi } from "../../../api/cattles";
import { uploadApi } from "../../../api/uploadApi";
import {
  COW_BREEDS,
  BUFFALO_BREEDS,
} from "../../../constants/cattleBreeds";

import AppText from "../../../components/AppText";
import { useTranslation } from "react-i18next";

const CATTLE_SEX = {
  MALE: "MALE",
  FEMALE: "FEMALE",
};

export default function EditCattleScreen({ route, navigation }) {
  const { t } = useTranslation();
  const { tag_id, cattle } = route.params;

  const [saving, setSaving] = useState(false);

  // 🔑 existing photo from backend
  const [photoUrl, setPhotoUrl] = useState(cattle.photo || "");

  // 🔑 new image picked by user (optional)
  const [imageMeta, setImageMeta] = useState(null);

  const [form, setForm] = useState({
    cattle_name: cattle.name,
    breed: cattle.breed,
    in_milk: cattle.in_milk,
    dob: cattle.dob || "",
  });

  const breeds =
    cattle.type === "BUFFALO" ? BUFFALO_BREEDS : COW_BREEDS;

  /* ---------------- PICK IMAGE (NO UPLOAD) ---------------- */

  const loadImage = async () => {
    const res = await launchImageLibrary({
      mediaType: "photo",
      quality: 0.7,
      maxWidth: 1024,
      maxHeight: 1024
    });

    if (res.didCancel) return;

    if (res.errorCode) {
      Alert.alert("Error", res.errorMessage);
      return;
    }

    if (res.assets[0].fileSize > 5 * 1024 * 1024) {
      Alert.alert("File Too Large", "Even after compression, this image is too large (over 5MB). Please select a smaller photo.");
      return;
    }

    setImageMeta(res.assets[0]); // local preview only
  };

  /* ---------------- UPLOAD ONLY IF CHANGED ---------------- */

  const uploadImageIfNeeded = async () => {
    if (!imageMeta) {
      // photo not changed
      return photoUrl;
    }

    const result = await uploadApi.uploadCattlePhoto(imageMeta);
    return result.photo_url;
  };

  /* ---------------- SAVE ---------------- */

  const saveChanges = async () => {
    setSaving(true);

    try {
      const finalPhotoUrl = await uploadImageIfNeeded();

      await cattleApi.updateCattle(tag_id, {
        ...form,
        photo: finalPhotoUrl,
      });

      Alert.alert("Success", t('cattle_updated'));
      navigation.goBack();
    } catch (err) {
      Alert.alert(
        "Error",
        err?.error || err?.message || t('failed_update_cattle')
      );
    } finally {
      setSaving(false);
    }
  };

  /* ---------------- UI COMPONENTS ---------------- */

  const Radio = ({ label, selected, onPress }) => (
    <TouchableOpacity style={styles.radio} onPress={onPress}>
      <View style={[styles.radioDot, selected && styles.radioDotActive]} />
      <AppText>{label}</AppText>
    </TouchableOpacity>
  );

  /* ---------------- RENDER ---------------- */

  return (
    <ScrollView style={styles.container}>
      <AppText style={styles.title}>{t('edit_your_cattle')}</AppText>
      <AppText style={styles.title}>{cattle.name}</AppText>
      <AppText style={styles.sub}>Tag ID: {tag_id}</AppText>

      <AppText style={styles.label}>{t('cattle_name')}</AppText>
      <TextInput
        style={styles.input}
        placeholder="Enter cattle name"
        placeholderTextColor="#94A3B8"
        value={form.cattle_name}
        onChangeText={(v) => setForm((p) => {return {...p, cattle_name: v}})}
      />

      {/* PHOTO */}
      <AppText style={styles.label}>{t('photo')}</AppText>

      <TouchableOpacity style={styles.imageWrapper} onPress={loadImage}>
        <Image
          source={
            imageMeta?.uri
              ? { uri: imageMeta.uri }
              : photoUrl
              ? { uri: photoUrl }
              : require("../../../assets/photo_not_loaded_placeholder.jpg")
          }
          style={styles.image}
        />
      </TouchableOpacity>

      <AppText style={styles.hint}>{t('tap_to_update_photo')}</AppText>

      {/* SEX
      <AppText style={styles.label}>Sex</AppText>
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
      <AppText style={styles.label}>{t('in_milk')}</AppText>
      <View style={styles.row}>
        <Radio
          label={t('yes')}
          selected={form.in_milk === true}
          onPress={() => setForm({ ...form, in_milk: true })}
        />
        <Radio
          label={t('no')}
          selected={form.in_milk === false}
          onPress={() => setForm({ ...form, in_milk: false })}
        />
      </View>

      {/* DOB */}
      <AppText style={styles.label}>{t('dob')}</AppText>
      <TextInput
        style={styles.input}
        value={form.dob}
        onChangeText={(v) => setForm({ ...form, dob: v })}
        placeholder="YYYY-MM-DD"
        placeholderTextColor="#94A3B8"
      />

      {/* BREED */}
      <AppText style={styles.label}>{t('breed')}</AppText>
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

      {/* SAVE */}
      <TouchableOpacity
        style={styles.submitBtn}
        onPress={saveChanges}
        disabled={saving}
      >
        {saving ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <AppText style={styles.submitText}>{t('save_changes')}</AppText>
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

  hint: {
    fontSize: 12,
    color: "#94A3B8",
    marginTop: 6,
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
    gap: 8,
  },

  radioDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "#1A1C1E",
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
    marginBottom: 200
  },

  submitText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "700",
  },

  imageWrapper: {
    width: "100%",
    aspectRatio: 4 / 3,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#E2E8F0",
    marginTop: 10,
  },

  image: {
    width: "100%",
    height: "100%",
  },

  input: {
    borderBottomWidth: 1,
    borderColor: "#E2E8F0",
    fontSize: 16,
    paddingVertical: 6,
    color: "#1A1C1E",
  },
});
