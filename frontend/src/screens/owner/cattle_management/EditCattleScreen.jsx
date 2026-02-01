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

import { colors } from "../../../theme/colors";
import { theme } from "../../../theme/theme";
import FadeInView from "../../../components/animations/FadeInView";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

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
      <Text style={[styles.radioLabel, theme.fonts.bodyMedium]}>{label}</Text>
    </TouchableOpacity>
  );

  /* ---------------- RENDER ---------------- */

  return (
    <ScrollView style={styles.container}>
      <FadeInView delay={100}>
        <Text style={[styles.title, theme.fonts.headlineMedium]}>Edit Cattle</Text>
        <Text style={[styles.sub, theme.fonts.bodyMedium]}>Tag ID: {tag_id}</Text>

        {/* PHOTO */}
        <Text style={[styles.label, theme.fonts.labelLarge]}>Photo</Text>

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
          <View style={styles.editIconOverlay}>
            <Icon name="pencil" size={20} color={colors.white} />
          </View>
        </TouchableOpacity>

        <Text style={[styles.hint, theme.fonts.bodySmall]}>Tap image to update photo (optional)</Text>

        {/* SEX */}
        <Text style={[styles.label, theme.fonts.labelLarge]}>Sex</Text>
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
        <Text style={[styles.label, theme.fonts.labelLarge]}>In Milk</Text>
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
        <Text style={[styles.label, theme.fonts.labelLarge]}>Date of Birth</Text>
        <TextInput
          style={[styles.input, theme.fonts.bodyLarge]}
          value={form.dob}
          onChangeText={(v) => setForm({ ...form, dob: v })}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={colors.gray}
        />

        {/* BREED */}
        <Text style={[styles.label, theme.fonts.labelLarge]}>Breed</Text>
        <View style={{ marginTop: 10 }}>
          {breeds.map((b) => (
            <TouchableOpacity
              key={b}
              style={[
                styles.breedItem,
                form.breed === b && styles.breedActive,
              ]}
              onPress={() => setForm({ ...form, breed: b })}
            >
              <Text style={[theme.fonts.bodyMedium, { color: colors.textPrimary }]}>{b}</Text>
              {form.breed === b && <Icon name="check" size={20} color={colors.primary} />}
            </TouchableOpacity>
          ))}
        </View>

        {/* SAVE */}
        <TouchableOpacity
          style={styles.submitBtn}
          onPress={saveChanges}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.submitText}>Save Changes</Text>
          )}
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </FadeInView>
    </ScrollView>
  );
}

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 20 },
  title: { color: colors.textPrimary },
  sub: { color: colors.gray, marginBottom: 20 },

  label: {
    color: colors.gray,
    marginTop: 20,
  },

  hint: {
    color: colors.gray,
    marginTop: 6,
  },

  input: {
    borderBottomWidth: 1,
    borderColor: colors.border,
    paddingVertical: 6,
    color: colors.textPrimary,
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
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.textPrimary,
  },

  radioDotActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  
  radioLabel: {
    color: colors.textPrimary,
  },

  breedItem: {
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  breedActive: {
    backgroundColor: colors.primary + "10", // 10% opacity
  },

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
    aspectRatio: 4 / 3,
    borderRadius: theme.roundness,
    overflow: "hidden",
    backgroundColor: colors.surface,
    marginTop: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },

  image: {
    width: "100%",
    height: "100%",
  },

  editIconOverlay: {
    position: "absolute",
    bottom: 10,
    right: 10,
    backgroundColor: "rgba(0,0,0,0.6)",
    padding: 8,
    borderRadius: 20,
  },
});
