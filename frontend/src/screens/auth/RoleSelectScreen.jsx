import React, { useEffect } from "react";
import { View, TouchableOpacity, StyleSheet, Dimensions, Alert } from "react-native";

const { width } = Dimensions.get("window");

import { PermissionsAndroid, Platform, Linking } from "react-native";
import Geocoder from "react-native-geocoding";

import Geolocation from "react-native-geolocation-service";
import AppText from '../../components/AppText';
import FarmerIcon from "../../components/icons/FarmerIcon";
import DoctorIcon from "../../components/icons/DoctorIcon";

import { useTranslation } from "react-i18next";

export default function RoleSelectScreen({ navigation }) {
  const { t } = useTranslation();
  return (
    <View style={styles.container}>
      {/* 1. Header Section */}
      <View style={styles.header}>
        <AppText style={styles.title}>{t('welcome')}</AppText>
        <AppText style={styles.subtitle}>{t('select_role_btn')}</AppText>
      </View>

      {/* 2. Selection Buttons */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.card, styles.ownerCard]}
          activeOpacity={0.8}
          onPress={() => navigation.navigate("Login", { role: "owner" })}
        >
          <FarmerIcon />
          <AppText style={styles.cardText}>{t('cattle_label')}</AppText>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.card, styles.doctorCard]}
          activeOpacity={0.8}
          onPress={() => navigation.navigate("Login", { role: "doctor" })}
        >
          <DoctorIcon />
          <AppText style={styles.cardText}>{t('iam_doctor')}</AppText>
        </TouchableOpacity>
      </View>

      {/* 3. Footer Section */}
      <TouchableOpacity
        onPress={() => navigation.navigate("EnterPhone")}
        style={styles.signupLink}
      >
        <AppText style={styles.footerText}>
          {t('no_account')} <AppText style={styles.signupText}>{t('sign_up')}</AppText>
        </AppText>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FA", // Light professional grey/blue
    paddingHorizontal: 30,
    justifyContent: "center",
  },
  header: {
    marginBottom: 50,
  },
  title: {
    fontSize: 32,
    fontWeight: "800",
    color: "#1A1C1E",
  },
  subtitle: {
    fontSize: 16,
    color: "#6C727A",
    marginTop: 8,
  },
  buttonContainer: {
    gap: 20, // Space between cards
  },
  card: {
    backgroundColor: "#FFFFFF",
    padding: 24,
    borderRadius: 20,
    flexDirection: "row",
    justifyContent: "space-evenly",
    alignItems: "center",
    // Shadow for iOS
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    // Elevation for Android
    elevation: 5,
  },
  ownerCard: {
    borderLeftWidth: 6,
    borderLeftColor: "#4CAF50", // Green for owners
  },
  doctorCard: {
    borderLeftWidth: 6,
    borderLeftColor: "#2196F3", // Blue for doctors
  },
  cardEmoji: {
    fontSize: 30,
    marginRight: 20,
  },
  cardText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1A1C1E",
  },
  signupLink: {
    marginTop: 40,
    alignItems: "center",
  },
  footerText: {
    color: "#6C727A",
    fontSize: 14,
  },
  signupText: {
    color: "#2196F3",
    fontWeight: "700",
  },
});