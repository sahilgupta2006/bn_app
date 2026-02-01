import React, { useState } from "react";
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

import { launchImageLibrary } from "react-native-image-picker";
import { colors } from "../../../theme/colors";
import { theme } from "../../../theme/theme";
import FadeInView from "../../../components/animations/FadeInView";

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
        quality: 1
      };
  
      const response = await launchImageLibrary(options);
  
      if (response.error) {
        Alert.alert("Error while picking image", response.error);
      } else if (!response.didCancel) {
        const meta = response.assets?.[0];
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
  
        Alert.alert("Profile photo updated successfully", "", ["OK", () => {setPhotoModalVisible(false)}]);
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
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!owner) {
    return (
      <View style={styles.center}>
        <Text style={{ color: colors.textPrimary }}>Unable to load profile</Text>
      </View>
    );
  }

  const completionPercent = calculateProfileCompletion(owner);
  const initials = getInitials(owner.full_name);

  return (
    <FadeInView style={styles.container}>
      <ScrollView 
        contentContainerStyle={{ paddingBottom: 40 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}     // Android spinner color
            tintColor={colors.primary}      // iOS spinner color
          />
        }
      >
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
                  source={{uri: owner.profile_photo }}
                  style={styles.modalPhoto}
                  resizeMode="cover"
                ></Image>)
                : (<View style={[styles.modalPhotoFallback, {borderWidth: 1, borderColor: colors.border}]}>
                  <Text style={styles.modalInitials}>{initials}</Text>
                </View>)
              )}
            </View>
  
  
              <TouchableOpacity
                style={styles.modalPrimaryBtn}
                onPress={modalPhoto ? updateProfilePhoto : selectImageFromLibrary}
              >
                <Text style={styles.modalPrimaryText}>
                  {modalPhoto ? "Update With This Photo" : "Choose Photo"}
                </Text>
              </TouchableOpacity>
  
  
              <TouchableOpacity
                style={styles.modalSecondaryBtn}
                onPress={() => {
                  setModalPhoto(null);
                  setPhotoModalVisible(false);
                }}
              >
                <Text style={styles.modalSecondaryText}>Cancel</Text>
              </TouchableOpacity>
  
            </View>
          </View>
        </Modal>

      {/* ---------------- HEADER ---------------- */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => setPhotoModalVisible(true)}>
          <View style={styles.avatarWrapper}>
            {owner.profile_photo && !imageError ? (
              <Image
                source={{ uri: owner.profile_photo }}
                style={styles.avatarImage}
                onError={() => setImageError(true)}
              />
            ) : (
              <Text style={styles.avatarInitials}>{initials}</Text>
            )}
          </View>
        </TouchableOpacity>

        <Text style={styles.userName}>{owner.full_name}</Text>

        <Text style={styles.userPhone}>
          {owner.mobile_number || "Phone not available"}
        </Text>

        {/* -------- Profile Completion -------- */}
        <View style={styles.completionWrapper}>
          <View style={styles.completionHeader}>
            <Text style={styles.completionText}>Profile Completion</Text>
            <Text style={styles.completionPercent}>{completionPercent}%</Text>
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
          <Text style={styles.editButtonText}>Edit Profile</Text>
        </TouchableOpacity>
      </View>

      {/* ---------------- BASIC INFO ---------------- */}
      <View style={styles.infoSection}>
        <InfoRow label="Address" value={owner.address} />
        <InfoRow label="Date of Birth" value={formatDob(owner.dob)} />
        <InfoRow label="Sex" value={owner.sex} />
        <InfoRow label="Language" value={owner.language_pref} />
        <InfoRow label="Email" value={owner.email} />
        <InfoRow label="GSTIN" value={owner.gstin} />
        <InfoRow label="Aadhar" value={owner.aadhar} />
        <InfoRow label="Facebook" value={owner.facebook_id} />
        <InfoRow label="Instagram" value={owner.instagram_id} />
      </View>

      <TouchableOpacity style={styles.logoutButton} onPress={logout}>
        <Text style={styles.logoutText}>Log Out</Text>
      </TouchableOpacity>
    </ScrollView>
    </FadeInView>
  );
}

/* ---------------- INFO ROW ---------------- */
const InfoRow = ({ label, value }) => (
  <View style={styles.infoRow}>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={styles.infoValue}>{value || "—"}</Text>
  </View>
);

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  header: {
    alignItems: "center",
    paddingVertical: 40,
    backgroundColor: colors.surface,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    elevation: 4,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },

  avatarWrapper: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.surface,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 15,
    overflow: "hidden",
    borderWidth: 3,
    borderColor: colors.primary,
  },

  avatarImage: {
    width: "100%",
    height: "100%",
  },

  avatarInitials: {
    fontSize: 32,
    fontWeight: "800",
    color: colors.primary,
  },

  userName: {
    fontSize: 22,
    fontWeight: "800",
    color: colors.textPrimary,
  },

  userPhone: {
    fontSize: 14,
    color: colors.gray,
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
    color: colors.gray,
  },

  completionPercent: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.primary,
  },

  progressBarBg: {
    height: 8,
    width: "100%",
    backgroundColor: colors.border,
    borderRadius: 6,
    overflow: "hidden",
  },

  progressBarFill: {
    height: "100%",
    backgroundColor: colors.primary,
  },

  editButton: {
    marginTop: 20,
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },

  editButtonText: {
    fontWeight: "600",
    color: colors.textPrimary,
  },

  infoSection: {
    marginTop: 20,
    paddingHorizontal: 20,
  },

  infoRow: {
    marginBottom: 14,
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: theme.roundness,
    borderWidth: 1,
    borderColor: colors.border,
  },

  infoLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.gray,
  },

  infoValue: {
    fontSize: 15,
    color: colors.textPrimary,
    marginTop: 4,
  },

  logoutButton: {
    margin: 20,
    marginTop: 20,
    backgroundColor: colors.errorContainer,
    paddingVertical: 18,
    borderRadius: theme.roundness,
    alignItems: "center",
  },

  logoutText: {
    color: colors.error,
    fontSize: 16,
    fontWeight: "700",
  },

  modalBackdrop: {
    flex: 1, backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center", alignItems: "center",
  },

  modalCard: {
    width: "85%", backgroundColor: colors.surface,
    borderRadius: 24, padding: 28, alignItems: "center",
  },

  modalPhotoWrapper: {
    width: "100%",
    height: 260,
    borderRadius: 18,
    backgroundColor: colors.border,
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
    color: colors.textPrimary,
  },


  modalPrimaryBtn: {
    width: "100%", backgroundColor: colors.primary,
    paddingVertical: 16, borderRadius: theme.roundness,
    alignItems: "center", marginBottom: 12,
  },

  modalPrimaryText: { color: colors.white, fontWeight: "700" },
  modalSecondaryText: { color: colors.gray, fontWeight: "600" },
});
