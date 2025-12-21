import React, {useEffect} from "react";
import { View, Text, TouchableOpacity, StyleSheet, Dimensions, Alert } from "react-native";

const { width } = Dimensions.get("window");

export default function RoleSelectScreen({ navigation }) {

  useEffect(() => {
  fetch("http://192.168.0.224:3000/")
    .then(res => res.text())
    .then(data => Alert.alert("FETCH OK", data))
    .catch(err => Alert.alert("FETCH FAIL", err.message));
}, []);

  return (
    <View style={styles.container}>
      {/* 1. Header Section */}
      <View style={styles.header}>
        <Text style={styles.title}>Welcome</Text>
        <Text style={styles.subtitle}>Please select your role to continue</Text>
      </View>

      {/* 2. Selection Buttons */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity 
          style={[styles.card, styles.ownerCard]} 
          activeOpacity={0.8}
          onPress={() => navigation.navigate("Login", { role: "owner" })}
        >
          <Text style={styles.cardEmoji}>🤠</Text>
          <Text style={styles.cardText}>I am a cattle owner</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.card, styles.doctorCard]} 
          activeOpacity={0.8}
          onPress={() => navigation.navigate("Login", { role: "doctor" })}
        >
          <Text style={styles.cardEmoji}>🩺</Text>
          <Text style={styles.cardText}>I am a doctor</Text>
        </TouchableOpacity>
      </View>

      {/* 3. Footer Section */}
      <TouchableOpacity 
        onPress={() => navigation.navigate("EnterPhone")}
        style={styles.signupLink}
      >
        <Text style={styles.footerText}>
          Don't have an account? <Text style={styles.signupText}>Sign Up</Text>
        </Text>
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