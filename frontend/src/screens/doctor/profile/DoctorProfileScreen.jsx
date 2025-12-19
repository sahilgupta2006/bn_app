// screens/doctor/DoctorProfileScreen.jsx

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
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { doctorApi } from "../../../api/doctors";
import { useAuth } from "../../../context/AuthContext";

/* -------- PROFILE COMPLETION -------- */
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

  const filled = fields.filter(
    (v) => v !== null && v !== undefined && v !== ""
  ).length;

  return Math.round((filled / fields.length) * 100);
};
/* ----------------------------------- */

export default function DoctorProfileScreen() {

  const DOCTOR_ROLE_LABELS = {
    is_vd: "Veterinary Doctor (VD)",
    is_ait: "Artificial Insemination Technician (AIT)",
    is_vp: "Veterinary Practitioner (VP)",
  };

  const navigation = useNavigation();
  const { logout } = useAuth();

  const [loading, setLoading] = useState(true);
  const [doctor, setDoctor] = useState(null);

  const doctorRoles =
    doctor
      ? Object.entries(DOCTOR_ROLE_LABELS)
          .filter(([key]) => doctor[key] === true)
          .map(([, label]) => label)
      : [];



  useFocusEffect(
    React.useCallback(() => {
      fetchDoctor();
    }, [])
  );

  const fetchDoctor = async () => {
    try {
      const data = await doctorApi.getMe();
      setDoctor(data);
    } catch (err) {
      Alert.alert("Error", err?.error || "Failed to load doctor profile");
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

  if (!doctor) {
    return (
      <View style={styles.center}>
        <Text>Unable to load profile</Text>
      </View>
    );
  }

  const completion = calculateCompletion(doctor);

  return (
    <ScrollView style={styles.container}>
      {/* -------- HEADER -------- */}
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {doctor.full_name
              ?.split(" ")
              .map(n => n[0])
              .slice(0, 2)
              .join("")
              .toUpperCase()}
          </Text>
        </View>


        <Text style={styles.name}>{doctor.full_name}</Text>
        <Text style={styles.sub}>{doctor.email || "No email provided"}</Text>

        {/* Completion */}
        <View style={styles.progressWrap}>
          <View style={styles.progressRow}>
            <Text style={styles.progressLabel}>Profile Completion</Text>
            <Text style={styles.progressPercent}>{completion}%</Text>
          </View>
          <View style={styles.progressBg}>
            <View
              style={[
                styles.progressFill,
                { width: `${completion}%` },
              ]}
            />
          </View>
        </View>

        <TouchableOpacity
          style={styles.editBtn}
          onPress={() => navigation.navigate("EditDoctorProfile")}
        >
          <Text style={styles.editText}>Edit Profile</Text>
        </TouchableOpacity>
      </View>

      {/* -------- DETAILS -------- */}
      {/* -------- DOCTOR ROLES -------- */}
      <Section title="Doctor Roles">
      {doctorRoles.length === 0 ? (
        <Info label="Roles" value="No roles assigned yet" />
      ) : (
        doctorRoles.map((role) => (
          <View key={role} style={styles.roleRow}>
            <Text style={styles.roleText}>{role}</Text>
          </View>
        ))
      )}
      </Section>

      <Section title="Doctor Details">
        <Info label="Full Name" value={doctor.full_name} />
        <Info label="Email" value={doctor.email} />
        <Info label="DOB" value={doctor.dob} />
        <Info label="Sex" value={doctor.sex} />
        <Info label="Language" value={doctor.language_pref} />
        <Info label="Aadhar" value={doctor.aadhar} />
        <Info label="Facebook" value={doctor.facebook_id} />
        <Info label="Instagram" value={doctor.instagram_id} />
        <Info
          label="Location"
          value={doctor.location ? "Location set" : "Not set"}
        />
      </Section>

      {/* -------- ACTIONS -------- */}
      <MenuItem
        icon="🎓"
        title="Qualifications"
        onPress={() => navigation.navigate("DoctorQualificationsStack")}
      />
      <MenuItem
        icon="🪪"
        title="Licenses"
        onPress={() => navigation.navigate("DoctorLicensesStack")}
      />

      {/* -------- LOGOUT -------- */}
      <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
        <Text style={styles.logoutText}>Log Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

/* ---------- SMALL COMPONENTS ---------- */

const Section = ({ title, children }) => (
  <View style={styles.section}>
    <Text style={styles.sectionTitle}>{title}</Text>
    {children}
  </View>
);

const Info = ({ label, value }) => (
  <View style={styles.infoRow}>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={styles.infoValue}>{value || "—"}</Text>
  </View>
);

const MenuItem = ({ icon, title, onPress }) => (
  <TouchableOpacity style={styles.card} onPress={onPress}>
    <View style={{ flexDirection: "row", alignItems: "center" }}>
      <Text style={{ fontSize: 18, marginRight: 14 }}>{icon}</Text>
      <Text style={styles.cardText}>{title}</Text>
    </View>
    <Text style={styles.arrow}>›</Text>
  </TouchableOpacity>
);

/* ---------- STYLES ---------- */

const styles = StyleSheet.create({

    roleRow: {
      backgroundColor: "#FFF",
      padding: 14,
      borderRadius: 14,
      marginBottom: 8,
    },

    roleText: {
      fontSize: 15,
      fontWeight: "700",
      color: "#1A1C1E",
    },

  container: { flex: 1, backgroundColor: "#F5F7FA" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },

  header: {
    backgroundColor: "#FFF",
    alignItems: "center",
    paddingVertical: 40,
  },
  avatarText: {
  fontSize: 36,
  fontWeight: "800",
  color: "#1A1C1E",
},

  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  name: { fontSize: 22, fontWeight: "800" },
  sub: { color: "#6C727A", marginTop: 4 },

  progressWrap: { width: "80%", marginTop: 16 },
  progressRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  progressLabel: { fontSize: 12, color: "#6C727A" },
  progressPercent: { fontWeight: "800", color: "#2196F3" },
  progressBg: {
    height: 8,
    backgroundColor: "#E2E8F0",
    borderRadius: 6,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#2196F3",
  },

  editBtn: {
    marginTop: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  editText: { fontWeight: "600" },

  section: { padding: 20 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#94A3B8",
    marginBottom: 10,
  },

  infoRow: {
    backgroundColor: "#FFF",
    padding: 14,
    borderRadius: 14,
    marginBottom: 8,
  },
  infoLabel: { fontSize: 12, color: "#6C727A" },
  infoValue: { fontSize: 15, fontWeight: "600", marginTop: 2 },

  card: {
    backgroundColor: "#FFF",
    padding: 18,
    borderRadius: 16,
    marginHorizontal: 20,
    marginBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  cardText: { fontSize: 16, fontWeight: "600" },
  arrow: { fontSize: 24, color: "#CBD5E1" },

  logoutBtn: {
    margin: 20,
    backgroundColor: "#FFEBEB",
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: "center",
  },
  logoutText: { color: "#FF5252", fontWeight: "700" },
});
