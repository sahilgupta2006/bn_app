import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { ownerApi } from "../../../api/owners";
import { useNavigation, useFocusEffect } from "@react-navigation/native";

import { useAuth } from "../../../context/AuthContext";

/* ---------------- PROFILE COMPLETION ---------------- */
const calculateProfileCompletion = (owner) => {
  if (!owner) return 0;

  const fields = [
    owner.profile_photo,
    owner.full_name,
    owner.dob,
    owner.sex,
    owner.aadhar,
    owner.village,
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
/* ---------------------------------------------------- */

export default function OwnerProfileScreen() {
  const navigation = useNavigation();

  const { logout } = useAuth();

  const [loading, setLoading] = useState(true);
  const [owner, setOwner] = useState(null);

  useFocusEffect(
    React.useCallback(() => {
      fetchOwner();
    }, [])
  );

  const fetchOwner = async () => {
    try {
      setLoading(true);
      const data = await ownerApi.getMe();
      setOwner(data);
    } catch (err) {
      Alert.alert("Error", err?.error || "Failed to load profile");
    } finally {
      setLoading(false);
    }
  };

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
        <Text>Unable to load profile</Text>
      </View>
    );
  }

  const completionPercent = calculateProfileCompletion(owner);

  return (
    <ScrollView style={styles.container}>
      {/* ---------------- HEADER ---------------- */}
      <View style={styles.header}>
        <View style={styles.avatarPlaceholder}>
          <Text style={styles.avatarEmoji}>👨‍🌾</Text>
        </View>

        <Text style={styles.userName}>{owner.full_name}</Text>

        <Text style={styles.userPhone}>
          {owner.mobile_number || "Phone not available"}
        </Text>

        {/* -------- Profile Completion -------- */}
        <View style={styles.completionWrapper}>
          <View style={styles.completionHeader}>
            <Text style={styles.completionText}>
              Profile Completion
            </Text>
            <Text style={styles.completionPercent}>
              {completionPercent}%
            </Text>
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

        {/* -------- Edit Button -------- */}
        <TouchableOpacity
          style={styles.editButton}
          onPress={() => navigation.navigate("EditOwnerProfile")}
        >
          <Text style={styles.editButtonText}>Edit Profile</Text>
        </TouchableOpacity>
      </View>

      {/* ---------------- BASIC INFO ---------------- */}
      <View style={styles.infoSection}>
        <InfoRow label="Village" value={owner.village} />
        <InfoRow label="Date of Birth" value={owner.dob} />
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

  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#E2E8F0",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 15,
  },

  avatarEmoji: { fontSize: 50 },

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
});
