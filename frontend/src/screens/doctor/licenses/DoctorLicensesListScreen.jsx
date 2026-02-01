import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Linking,
} from "react-native";
import { doctorLicensesApi } from "../../../api/doctorLicensesApi";
import { colors } from "../../../theme/colors";
import { theme } from "../../../theme/theme";
import FadeInView from "../../../components/animations/FadeInView";

import { useFocusEffect } from "@react-navigation/native";

export default function DoctorLicensesListScreen({ navigation }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchLicenses = async () => {
    try {
      const data = await doctorLicensesApi.getAll();
      setItems(data || []);
    } catch (err) {
      Alert.alert("Error", err?.error || "Failed to load licenses");
    } finally {
      setLoading(false);
    }
  };

 // Correct implementation
  useFocusEffect(
    useCallback(() => {
      fetchLicenses();
      
      // Optional: Return a cleanup function if needed
      return () => {
        // code to run when screen loses focus
      };
    }, []) // Add dependencies here if fetchLicenses depends on props/state
  );

  const deleteLicense = async (type) => {
    Alert.alert("Delete License", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await doctorLicensesApi.delete(type);
            fetchLicenses();
          } catch (err) {
            Alert.alert("Error", err?.error || "Failed to delete license");
          }
        },
      },
    ]);
  };

  const openPdf = async (url) => {
    if (!url) {
      Alert.alert("Error", "No document available");
      return;
    }

    const supported = await Linking.canOpenURL(url);
    if (!supported) {
      Alert.alert("Error", "Cannot open document");
      return;
    }

    Linking.openURL(url);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <FadeInView style={{flex: 1, backgroundColor: colors.background}}>
    <FlatList
      data={items}
      keyExtractor={(i) => i.type}
      contentContainerStyle={{ padding: 20 }}
      ListHeaderComponent={
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => navigation.navigate("AddDoctorLicense")}
        >
          <Text style={[styles.addText, theme.fonts.labelLarge]}>+ Add License</Text>
        </TouchableOpacity>
      }
      renderItem={({ item }) => (
        <View style={styles.card}>
          {/* LEFT */}
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, theme.fonts.titleMedium]}>{item.type}</Text>
            <Text style={[styles.status, theme.fonts.bodySmall]}>
              Status: {item.verification_status}
            </Text>

            {/* PDF PREVIEW */}
            <TouchableOpacity
              style={styles.pdfBox}
              onPress={() => openPdf(item.license_photo)}
            >
              <Text style={styles.pdfIcon}>📄</Text>
              <Text style={[styles.pdfText, theme.fonts.labelMedium]}>View License Document</Text>
            </TouchableOpacity>
          </View>

          {/* RIGHT ACTIONS */}
          <View style={styles.row}>
            <TouchableOpacity
              onPress={() =>
                navigation.navigate("EditDoctorLicense", {
                  license: item,
                })
              }
            >
              <Text style={[styles.edit, theme.fonts.labelMedium]}>Edit</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => deleteLicense(item.type)}>
              <Text style={[styles.delete, theme.fonts.labelMedium]}>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
      ListEmptyComponent={
        <Text style={[styles.empty, theme.fonts.bodyMedium]}>No licenses added yet</Text>
      }
    />
    </FadeInView>
  );
}

/* ---------------- STYLES ---------------- */
const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: colors.background },

  addBtn: {
    backgroundColor: colors.primary,
    padding: 16,
    borderRadius: theme.roundness,
    marginBottom: 20,
    alignItems: "center",
    elevation: 2,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  addText: { color: colors.white },

  card: {
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    elevation: 2,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },

  title: { color: colors.textPrimary },
  status: { marginTop: 4, color: colors.gray },

  pdfBox: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.background,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pdfIcon: { fontSize: 18, marginRight: 8, color: colors.textPrimary },
  pdfText: { color: colors.textSecondary },

  row: {
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginLeft: 12,
  },

  edit: { color: colors.secondary, marginBottom: 12 },
  delete: { color: colors.error },

  empty: {
    textAlign: "center",
    marginTop: 40,
    color: colors.gray,
  },
});
