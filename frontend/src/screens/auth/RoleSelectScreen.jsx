import React, {useEffect} from "react";
import { View, Text, TouchableOpacity, StyleSheet, Dimensions, Alert } from "react-native";

const { width } = Dimensions.get("window");

import { PermissionsAndroid, Platform, Linking } from "react-native";
import Geocoder from "react-native-geocoding";

import Geolocation from "react-native-geolocation-service";
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../theme/colors';
import { theme } from '../../theme/theme';
import FadeInView from '../../components/animations/FadeInView';

export default function RoleSelectScreen({ navigation }) {

  return (
    <View style={styles.container}>
      {/* 1. Header Section */}
      <FadeInView style={styles.header} delay={100}>
        <Text style={[styles.title, theme.fonts.displaySmall]}>Welcome</Text>
        <Text style={[styles.subtitle, theme.fonts.bodyLarge]}>Please select your role to continue</Text>
      </FadeInView>

      {/* 2. Selection Buttons */}
      <View style={styles.buttonContainer}>
        <FadeInView delay={300}>
          <TouchableOpacity 
            style={[styles.card, styles.ownerCard]} 
            activeOpacity={0.8}
            onPress={() => navigation.navigate("Login", { role: "owner" })}
          >
            <View style={[styles.iconContainer, { backgroundColor: colors.primary + "15" }]}>
               <Icon name="cow" size={32} color={colors.primary} />
            </View>
            <Text style={[styles.cardText, theme.fonts.titleMedium]}>I am a cattle owner</Text>
          </TouchableOpacity>
        </FadeInView>

        <FadeInView delay={500}>
          <TouchableOpacity 
            style={[styles.card, styles.doctorCard]} 
            activeOpacity={0.8}
            onPress={() => navigation.navigate("Login", { role: "doctor" })}
          >
            <View style={[styles.iconContainer, { backgroundColor: colors.secondary + "15" }]}>
               <Icon name="doctor" size={32} color={colors.secondary} />
            </View>
            <Text style={[styles.cardText, theme.fonts.titleMedium]}>I am a veterinarian</Text>
          </TouchableOpacity>
        </FadeInView>
      </View>

      {/* 3. Footer Section */}
      <FadeInView delay={700}>
        <TouchableOpacity 
          onPress={() => navigation.navigate("EnterPhone")}
          style={styles.signupLink}
        >
          <Text style={[styles.footerText, theme.fonts.bodyMedium]}>
            Don't have an account? <Text style={styles.signupText}>Sign Up</Text>
          </Text>
        </TouchableOpacity>
      </FadeInView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background, // Light professional grey/blue
    paddingHorizontal: 30,
    justifyContent: "center",
  },
  header: {
    marginBottom: 50,
  },
  title: {
    color: colors.textPrimary,
  },
  subtitle: {
    color: colors.textSecondary,
    marginTop: 8,
  },
  buttonContainer: {
    gap: 20, // Space between cards
  },
  card: {
    backgroundColor: colors.surface,
    padding: 24,
    borderRadius: theme.roundness,
    flexDirection: "row",
    alignItems: "center",
    // Shadow for iOS
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    // Elevation for Android
    elevation: 5,
  },
  ownerCard: {
    borderLeftWidth: 6,
    borderLeftColor: colors.primary, // Green for owners
  },
  doctorCard: {
    borderLeftWidth: 6,
    borderLeftColor: colors.secondary, // Blue for doctors
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 20
  },
  cardText: {
    color: colors.textPrimary,
  },
  signupLink: {
    marginTop: 50,
    alignItems: "center",
  },
  footerText: {
    color: colors.gray,
  },
  signupText: {
    fontWeight: "700",
    color: colors.primary,
  },
});