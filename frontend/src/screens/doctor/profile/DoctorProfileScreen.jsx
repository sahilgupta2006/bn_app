import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Image,
} from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { doctorApi } from "../../../api/doctors";
import { useAuth } from "../../../context/AuthContext";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

import { launchImageLibrary } from "react-native-image-picker";
import { updateProfile } from "@react-native-firebase/auth";
import { uploadApi } from "../../../api/uploadApi";

import { colors } from "../../../theme/colors";
import { theme } from "../../../theme/theme";
import FadeInView from "../../../components/animations/FadeInView";

/* ---------------- HELPERS ---------------- */
const formatDob = (dob) => (dob ? dob.split("T")[0] : "—");

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .map(w => w[0]?.toUpperCase())
    .slice(0, 2)
    .join("");

const calculateCompletion = (doctor) => {
  const fields = [
    doctor.profile_photo,
    doctor.full_name,
    doctor.email,
    doctor.dob,
    doctor.sex,
    doctor.language_pref,
    doctor.aadhar,
    doctor.facebook_id,
    doctor.instagram_id,
    doctor.location,
  ];

  return Math.round(
    (fields.filter(v => v !== null && v !== undefined && v !== "").length /
      fields.length) *
      100
  );
};
/* ---------------------------------------- */

export default function DoctorProfileScreen() {
  const navigation = useNavigation();
  const { logout } = useAuth();

  const [loading, setLoading] = useState(true);
  const [doctor, setDoctor] = useState(null);
  const [imageError, setImageError] = useState(false);
  const [photoModalVisible, setPhotoModalVisible] = useState(false);
  const [modalPhoto, setModalPhoto] = useState(null);

  const [refreshing, setRefreshing] = useState(false);

  const DOCTOR_ROLE_LABELS = {
    is_vd: "Veterinary Doctor (VD)",
    is_ait: "Artificial Insemination Technician (AIT)",
    is_vp: "Veterinary Practitioner (VP)",
  };

  const onRefresh = async () => {
    try {
      setRefreshing(true);
      await fetchDoctor();
    } finally {
      setRefreshing(false);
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


      const result = await doctorApi.updateMe({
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
 
  const fetchDoctor = async () => {
    try {
      setLoading(true);
      const data = await doctorApi.getMe();
      setDoctor(data);
      setImageError(false);
    } catch {
      Alert.alert("Error", "Failed to load doctor profile");
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(useCallback(() => {
    fetchDoctor();
  }, []));

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!doctor) {
    return (
      <View style={styles.center}>
        <Text style={{color: colors.textPrimary}}>Unable to load profile</Text>
      </View>
    );
  }

  const completion = calculateCompletion(doctor);
  const initials = getInitials(doctor.full_name);

  const doctorRoles = Object.entries(DOCTOR_ROLE_LABELS)
    .filter(([key]) => doctor[key])
    .map(([, label]) => label);

  return (
    <ScrollView style={styles.container}
    refreshControl={
      <RefreshControl
        refreshing={refreshing}
        onRefresh={onRefresh}
        colors={[colors.primary]}     // Android spinner color
        tintColor={colors.primary}      // iOS spinner color
      />}>

      {/* ================= MODAL ================= */}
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
              doctor.profile_photo && !imageError ? 
              (<Image
                source={{uri: doctor.profile_photo }}
                style={styles.modalPhoto}
                resizeMode="cover"
              ></Image>)
              : (<View style={styles.modalPhotoFallback}>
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
      {/* ======================================== */}

      {/* ---------------- HEADER ---------------- */}
      <FadeInView>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => setPhotoModalVisible(true)}>
          <View style={styles.avatarWrapper}>
            {doctor.profile_photo && !imageError ? (
              <Image
                source={{ uri: doctor.profile_photo }}
                style={styles.avatarImage}
                onError={() => setImageError(true)}
              />
            ) : (
              <Text style={styles.avatarInitials}>{initials}</Text>
            )}
          </View>
        </TouchableOpacity>

        <Text style={styles.userName}>{doctor.full_name}</Text>
        <Text style={styles.userSub}>{doctor.email || "No email provided"}</Text>

        <View style={styles.completionWrapper}>
          <View style={styles.completionHeader}>
            <Text style={styles.completionText}>Profile Completion</Text>
            <Text style={styles.completionPercent}>{completion}%</Text>
          </View>
          <View style={styles.progressBarBg}>
            <View
              style={[styles.progressBarFill, { width: `${completion}%` }]}
            />
          </View>
        </View>

        <TouchableOpacity
          style={styles.editButton}
          onPress={() => navigation.navigate("EditDoctorProfile")}
        >
          <Text style={styles.editButtonText}>Edit Profile</Text>
        </TouchableOpacity>
      </View>

      {/* ---------------- ROLES ---------------- */}
      <View style={styles.infoSection}>
        <Text style={styles.sectionTitle}>Doctor Roles (Verified by us based on provided licenses and qualifications)</Text>
        {doctorRoles.length === 0 ? (
          <InfoRow label="Roles" value="No roles assigned yet" />
        ) : (
          doctorRoles.map(role => (
            <View key={role} style={styles.roleRow}>
              <Text style={styles.roleText}>{role}</Text>
            </View>
          ))
        )}
      </View>

      {/* ---------------- DETAILS ---------------- */}
      <View style={styles.infoSection}>
        <Text style={styles.sectionTitle}>Doctor Details</Text>

        <InfoRow label="DOB" value={formatDob(doctor.dob)} />
        <InfoRow label="Sex" value={doctor.sex} />
        <InfoRow label="Language" value={doctor.language_pref} />

        <InfoRow label="Address" value={doctor.address} />

        <InfoRow label="Aadhar" value={doctor.aadhar} />
        <InfoRow label="Facebook" value={doctor.facebook_id} />
        <InfoRow label="Instagram" value={doctor.instagram_id} />

        <InfoRow
          label="Location"
          value={doctor.location ? "Location set" : "Not set"}
        />
      </View>


      {/* ---------------- ACTIONS ---------------- */}
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate("DoctorQualificationsStack")}
      >
        <View style={{flexDirection: 'row', alignItems: 'center'}}>
          <Icon name="school" size={20} color={colors.primary} style={{marginRight: 10}} />
          <Text style={styles.cardText}>Qualifications</Text>
        </View>
        <Icon name="chevron-right" size={20} color={colors.gray} />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate("DoctorLicensesStack")}
      >
        <View style={{flexDirection: 'row', alignItems: 'center'}}>
          <Icon name="card-account-details" size={20} color={colors.primary} style={{marginRight: 10}} />
          <Text style={styles.cardText}>Licenses</Text>
        </View>
        <Icon name="chevron-right" size={20} color={colors.gray} />
      </TouchableOpacity>

      <TouchableOpacity style={styles.logoutButton} onPress={logout}>
        <Text style={styles.logoutText}>Log Out</Text>
      </TouchableOpacity>
      </FadeInView>
    </ScrollView>
  );
}

/* ---------------- SMALL COMPONENT ---------------- */
const InfoRow = ({ label, value }) => (
  <View style={styles.infoRow}>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={styles.infoValue}>{value || "—"}</Text>
  </View>
);

/* ---------------- STYLES ---------------- */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: colors.background },

  header: { alignItems: "center", paddingVertical: 40, backgroundColor: colors.surface },

  avatarWrapper: {
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: colors.surface,
    justifyContent: "center", alignItems: "center",
    overflow: "hidden", marginBottom: 15,
    borderWidth: 2,
    borderColor: colors.primary
  },

  avatarImage: { width: "100%", height: "100%" },
  avatarInitials: { fontSize: 32, fontWeight: "800", color: colors.primary },

  userName: { fontSize: 22, fontWeight: "800", color: colors.textPrimary },
  userSub: { color: colors.gray, marginTop: 4 },

  completionWrapper: { width: "100%", marginTop: 20, paddingHorizontal: 30 },
  completionHeader: { flexDirection: "row", justifyContent: "space-between" },
  completionText: { fontSize: 13, color: colors.gray },
  completionPercent: { fontWeight: "800", color: colors.primary },

  progressBarBg: {
    height: 8, backgroundColor: colors.border,
    borderRadius: 6, overflow: "hidden",
  },
  progressBarFill: { height: "100%", backgroundColor: colors.primary },

  editButton: {
    marginTop: 20, borderWidth: 1, borderColor: colors.border,
    borderRadius: 20, paddingHorizontal: 20, paddingVertical: 8,
  },
  editButtonText: { color: colors.textPrimary, fontWeight: "600" },

  infoSection: { marginTop: 20, paddingHorizontal: 20 },
  sectionTitle: { fontSize: 13, color: colors.gray, marginBottom: 10 },

  infoRow: { marginBottom: 14 },
  infoLabel: { fontSize: 12, color: colors.gray },
  infoValue: { fontSize: 15, marginTop: 2, color: colors.textPrimary },

  roleRow: {
    backgroundColor: colors.surface,
    padding: 14, borderRadius: 14, marginBottom: 8,
    borderWidth: 1, borderColor: colors.border
  },
  roleText: { color: colors.textPrimary, fontWeight: "500" },

  card: {
    backgroundColor: colors.surface, padding: 18,
    borderRadius: 16, marginHorizontal: 20, marginBottom: 12,
    flexDirection: "row", justifyContent: "space-between", alignItems: 'center',
    borderWidth: 1, borderColor: colors.border,
    elevation: 1
  },
  cardText: { fontSize: 16, fontWeight: "600", color: colors.textPrimary },

  logoutButton: {
    margin: 20, backgroundColor: colors.errorContainer,
    paddingVertical: 18, borderRadius: 16, alignItems: "center",
  },
  logoutText: { color: colors.error, fontWeight: "700" },

  /* MODAL */
  modalBackdrop: {
    flex: 1, backgroundColor: colors.backdrop,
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
    height: "100%",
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
  modalSecondaryBtn: { paddingVertical: 10 },
  modalSecondaryText: { color: colors.gray, fontWeight: "600" },
});
