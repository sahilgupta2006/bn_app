import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
  RefreshControl,
  Modal
} from "react-native";
import { ownerApi } from "../../../api/owners";
import { uploadApi } from "../../../api/uploadApi";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { useAuth } from "../../../context/AuthContext";

import Avatar from "../../../components/Avatar";

import AppText from "../../../components/AppText";


import { launchImageLibrary } from "react-native-image-picker";

/* ---------------- HELPERS ---------------- */
const formatDob = (dob) => {
  if (!dob) return "—";
  return dob.split("T")[0];
};

const getInitials = (name) => {
  if (!name) return "";
  return name
    .trim()
    .split(/\s+/)
    .map((w) => w[0].toUpperCase())
    .slice(0, 2)
    .join("");
};

const calculateProfileCompletion = (owner) => {
  if (!owner) return 0;

  const fields = [
    owner.profile_photo,
    owner.full_name,
    owner.dob,
    owner.sex,
    owner.aadhar,
    owner.address,
    owner.language_pref,
    owner.email,
    owner.gstin,
    owner.facebook_id,
    owner.instagram_id,
    owner.location,
  ];

  const filled = fields.filter(
    (v) => v !== null && v !== undefined && v !== ""
  ).length;

  return Math.round((filled / fields.length) * 100);
};
/* ----------------------------------------- */

export default function OwnerProfileScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { logout } = useAuth();

  const [loading, setLoading] = useState(true);
  const [owner, setOwner] = useState(null);
  const [imageError, setImageError] = useState(false);

  const [modalPhoto, setModalPhoto] = useState(null);
  const [photoModalVisible, setPhotoModalVisible] = useState(false);

  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    React.useCallback(() => {
      fetchOwner();
    }, [])
  );

  const onRefresh = async () => {
    fetchOwner();
  };

  const fetchOwner = async () => {
    try {
      setLoading(true);
      const data = await ownerApi.getMe();
      setOwner(data);
      setImageError(false);
    } catch (err) {
      Alert.alert("Error", err?.error || "Failed to load profile");
    } finally {
      setLoading(false);
    }
  };

  const selectImageFromLibrary = async () => {
    const options = {
      mediaType: 'photo',
      quality: 0.7,
      maxWidth: 1024,
      maxHeight: 1024
    };

    const response = await launchImageLibrary(options);

    if (response.error) {
      Alert.alert("Error while picking image", response.error);
    } else if (!response.didCancel) {
      const meta = response.assets?.[0];
      if (meta && meta.fileSize > 5 * 1024 * 1024) {
        Alert.alert("File Too Large", "Even after compression, this image is too large (over 5MB). Please select a smaller photo.");
        return;
      }
      setModalPhoto(meta);
    }
  };

  const updateProfilePhoto = async () => {
    if (!modalPhoto.uri) {
      return Alert.alert("Invalid Update Photo");
    }

    try {
      const uploadRes = await uploadApi.uploadProfilePhoto(modalPhoto);
      Alert.alert("UPLOAD RESULT", uploadRes.photo_url);


      const result = await ownerApi.updateMe({
        profile_photo: uploadRes.photo_url
      });

      Alert.alert("Profile photo updated successfully", "", ["OK", () => { setPhotoModalVisible(false) }]);
    } catch (error) {
      const msg =
        error?.response?.data?.error ||   // backend error
        error?.message ||                 // axios message
        "Something went wrong";

      Alert.alert("Error updating the photo", msg);
      // Alert.alert("Error updating the photo", error?.message || "Something went wrong");
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!owner) {
    return (
      <View style={styles.center}>
        <AppText>{t('unable_load_profile')}</AppText>
      </View>
    );
  }

  const completionPercent = calculateProfileCompletion(owner);
  const initials = getInitials(owner.full_name);

  return (
    <ScrollView style={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={["#2196F3"]}     // Android spinner color
          tintColor="#2196F3"      // iOS spinner color
        />}>
      <Modal
        visible={photoModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPhotoModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>

            <View style={styles.modalPhotoWrapper}>
              {modalPhoto && modalPhoto.uri ? (
                <Image
                  source={{ uri: modalPhoto.uri }}
                  style={styles.modalPhoto}
                  resizeMode="cover"
                />
              ) : (
                owner.profile_photo && !imageError ?
                  (<Image
                    source={{ uri: owner.profile_photo }}
                    style={styles.modalPhoto}
                    resizeMode="cover"
                  ></Image>)
                  : (<View style={[styles.modalPhotoFallback, { borderWidth: 1, borderColor: "black" }]}>
                    <AppText style={styles.modalInitials}>{initials}</AppText>
                  </View>)
              )}
            </View>


            <TouchableOpacity
              style={styles.modalPrimaryBtn}
              onPress={modalPhoto ? updateProfilePhoto : selectImageFromLibrary}
            >
              <AppText style={styles.modalPrimaryText}>
                {modalPhoto ? t('update_with_this_photo') : t('choose_photo')}
              </AppText>
            </TouchableOpacity>


            <TouchableOpacity
              style={styles.modalSecondaryBtn}
              onPress={() => {
                setModalPhoto(null);
                setPhotoModalVisible(false);
              }}
            >
              <AppText style={styles.modalSecondaryText}>{t('cancel')}</AppText>
            </TouchableOpacity>

          </View>
        </View>
      </Modal>

      {/* ---------------- HEADER ---------------- */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => setPhotoModalVisible(true)}>
          <TouchableOpacity onPress={() => setPhotoModalVisible(true)}>
            <Avatar
              uri={owner.profile_photo}
              name={owner.full_name}
              size={100}
            />
          </TouchableOpacity>
        </TouchableOpacity>

        <AppText style={styles.userName}>{owner.full_name}</AppText>

        <AppText style={styles.userPhone}>
          {owner.mobile_numbers?.map(p => p.number).join(" | ") || t('phone_not_available')}
        </AppText>
        <AppText style={styles.userPhone}>
          {owner.email || t('no_email')}
        </AppText>

        {/* -------- Profile Completion -------- */}
        <View style={styles.completionWrapper}>
          <View style={styles.completionHeader}>
            <AppText style={styles.completionText}>{t('profile_completion')}</AppText>
            <AppText style={styles.completionPercent}>{completionPercent}%</AppText>
          </View>

          <View style={styles.progressBarBg}>
            <View
              style={[
                styles.progressBarFill,
                { width: `${completionPercent}%` },
              ]}
            />
          </View>
        </View>

        <TouchableOpacity
          style={styles.editButton}
          onPress={() => navigation.navigate("EditOwnerProfile")}
        >
          <AppText style={styles.editButtonText}>{t('edit_your_profile')}</AppText>
        </TouchableOpacity>
      </View>

      {/* ---------------- BASIC INFO ---------------- */}
      <View style={styles.infoSection}>
        <InfoRow label={t('address_label')} value={owner.address} />
        <InfoRow label={t('dob_label')} value={formatDob(owner.dob)} />
        <InfoRow label={t('sex')} value={owner.sex} />
        <InfoRow label={t('language_pref')} value={owner.language_pref} />
        <InfoRow label={t('email')} value={owner.email} />
        <InfoRow label={t('gstin')} value={owner.gstin} />
        <InfoRow label={t('aadhar_number')} value={owner.aadhar} />
        <InfoRow label={t('facebook_id_label')} value={owner.facebook_id} />
        <InfoRow label={t('instagram_id_label')} value={owner.instagram_id} />
      </View>

      <TouchableOpacity style={styles.logoutButton} onPress={logout}>
        <AppText style={styles.logoutText}>{t('logout')}</AppText>
      </TouchableOpacity>
    </ScrollView>
  );
}

/* ---------------- INFO ROW ---------------- */
const InfoRow = ({ label, value }) => (
  <View style={styles.infoRow}>
    <AppText style={styles.infoLabel}>{label}</AppText>
    <AppText style={styles.infoValue}>{value || "—"}</AppText>
  </View>
);

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FA",
  },

  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  header: {
    alignItems: "center",
    paddingVertical: 40,
    backgroundColor: "#FFF",
  },

  avatarWrapper: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#E2E8F0",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 15,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "black"
  },

  avatarImage: {
    width: "100%",
    height: "100%",
  },

  avatarInitials: {
    fontSize: 32,
    fontWeight: "800",
    color: "#1A1C1E",
  },

  userName: {
    fontSize: 22,
    fontWeight: "800",
    color: "#1A1C1E",
  },

  userPhone: {
    fontSize: 14,
    color: "#6C727A",
    marginTop: 4,
  },

  completionWrapper: {
    width: "100%",
    marginTop: 20,
    paddingHorizontal: 30,
  },

  completionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },

  completionText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#6C727A",
  },

  completionPercent: {
    fontSize: 13,
    fontWeight: "800",
    color: "#2196F3",
  },

  progressBarBg: {
    height: 8,
    width: "100%",
    backgroundColor: "#E2E8F0",
    borderRadius: 6,
    overflow: "hidden",
  },

  progressBarFill: {
    height: "100%",
    backgroundColor: "#2196F3",
  },

  editButton: {
    marginTop: 20,
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },

  editButtonText: {
    fontWeight: "600",
    color: "#1A1C1E",
  },

  infoSection: {
    marginTop: 20,
    paddingHorizontal: 20,
  },

  infoRow: {
    marginBottom: 14,
  },

  infoLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#6C727A",
  },

  infoValue: {
    fontSize: 15,
    color: "#1A1C1E",
    marginTop: 2,
  },

  logoutButton: {
    margin: 20,
    marginTop: 40,
    backgroundColor: "#FFEBEB",
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: "center",
  },

  logoutText: {
    color: "#FF5252",
    fontSize: 16,
    fontWeight: "700",
  },

  modalBackdrop: {
    flex: 1, backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center", alignItems: "center",
  },

  modalCard: {
    width: "85%", backgroundColor: "#FFF",
    borderRadius: 24, padding: 28, alignItems: "center",
  },

  modalPhotoWrapper: {
    width: "100%",
    height: 260,
    borderRadius: 18,
    backgroundColor: "#E2E8F0",
    overflow: "hidden",
    marginBottom: 24,
  },

  modalPhoto: {
    width: "100%",
    height: "100%"
  },

  modalPhotoFallback: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  modalInitials: {
    fontSize: 48,
    fontWeight: "800",
    color: "#1A1C1E",
  },


  modalPrimaryBtn: {
    width: "100%", backgroundColor: "#2196F3",
    paddingVertical: 16, borderRadius: 16,
    alignItems: "center", marginBottom: 12,
  },

  modalPrimaryText: { color: "#FFF", fontWeight: "700" },
  modalSecondaryText: { color: "#6C727A", fontWeight: "600" },
});
