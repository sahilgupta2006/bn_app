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

const CATTLE_SEX = {
  MALE: "MALE",
  FEMALE: "FEMALE",
};

export default function EditCattleScreen({ route, navigation }) {
  const { tag_id, cattle } = route.params;

  const [saving, setSaving] = useState(false);

  // 🔑 existing photo from backend
  const [photoUrl, setPhotoUrl] = useState(cattle.photo || "");

  // 🔑 new image picked by user (optional)
  const [imageMeta, setImageMeta] = useState(null);

  const [form, setForm] = useState({
    sex: cattle.sex,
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
      quality: 1,
    });

    if (res.didCancel) return;

    if (res.errorCode) {
      Alert.alert("Error", res.errorMessage);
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

      Alert.alert("Success", "Cattle updated");
      navigation.goBack();
    } catch (err) {
      Alert.alert(
        "Error",
        err?.error || err?.message || "Failed to update cattle"
      );
    } finally {
      setSaving(false);
    }
  };

  /* ---------------- UI COMPONENTS ---------------- */

  const Radio = ({ label, selected, onPress }) => (
    <TouchableOpacity style={styles.radio} onPress={onPress}>
      <View style={[styles.radioDot, selected && styles.radioDotActive]} />
      <Text>{label}</Text>
    </TouchableOpacity>
  );

  /* ---------------- RENDER ---------------- */

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Edit Cattle</Text>
      <Text style={styles.sub}>Tag ID: {tag_id}</Text>

      {/* PHOTO */}
      <Text style={styles.label}>Photo</Text>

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

      <Text style={styles.hint}>Tap image to update photo (optional)</Text>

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
});
