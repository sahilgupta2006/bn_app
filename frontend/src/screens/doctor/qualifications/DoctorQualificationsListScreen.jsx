import React, { useCallback, useEffect, useState } from "react";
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
import { doctorQualificationsApi } from "../../../api/doctorQualificationsApi";

import { useFocusEffect } from "@react-navigation/native";
import AppText from "../../../components/AppText";

export default function DoctorQualificationsListScreen({ navigation }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const data = await doctorQualificationsApi.getAll();
      setItems(data || []);
    } catch (err) {
      Alert.alert("Error", "Failed to load qualifications");
    } finally {
      setLoading(false);
    }
  };

  // Correct implementation
  useFocusEffect(
    useCallback(() => {
      fetchData();
      
      // Optional: Return a cleanup function if needed
      return () => {
        // code to run when screen loses focus
      };
    }, []) // Add dependencies here if fetchLicenses depends on props/state
  );

  const deleteItem = async (id) => {
    Alert.alert(
      "Delete Qualification",
      "Are you sure?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await doctorQualificationsApi.delete(id);
            fetchData();
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <FlatList
      data={items}
      keyExtractor={(i) => String(i.id)}
      contentContainerStyle={{ padding: 20 }}
      ListHeaderComponent={
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => navigation.navigate("AddDoctorQualification")}
        >
          <AppText style={styles.addText}>+ Add Qualification</AppText>
        </TouchableOpacity>
      }
      renderItem={({ item }) => (
        <View style={styles.card}>
          {/* LEFT */}
          <View style={{ flex: 1 }}>
            <AppText style={styles.title}>
              {item.degree_qualification}
            </AppText>
            <AppText style={styles.sub}>
              {item.institution}
            </AppText>

            {/* PDF PREVIEW */}
            <TouchableOpacity
              style={styles.pdfPreview}
              onPress={() => Linking.openURL(item.proof_document)}
            >
              <AppText style={styles.pdfIcon}>📄</AppText>
              <AppText style={styles.pdfText}>
                View uploaded document
              </AppText>
            </TouchableOpacity>
          </View>

          {/* RIGHT */}
          <TouchableOpacity onPress={() => deleteItem(item.id)}>
            <AppText style={styles.delete}>Delete</AppText>
          </TouchableOpacity>
        </View>
      )}
    />
  );
}

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  addBtn: {
    backgroundColor: "#1A1C1E",
    padding: 16,
    borderRadius: 14,
    marginBottom: 20,
    alignItems: "center",
  },

  addText: {
    color: "#FFF",
    fontWeight: "700",
  },

  card: {
    backgroundColor: "#FFF",
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
  },

  title: {
    fontWeight: "800",
    fontSize: 16,
  },

  sub: {
    color: "#6C727A",
    marginTop: 2,
    marginBottom: 10,
  },

  pdfPreview: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#F1F5F9",
  },

  pdfIcon: {
    fontSize: 20,
    marginRight: 10,
  },

  pdfText: {
    fontWeight: "600",
    color: "#1A1C1E",
  },

  delete: {
    color: "#EF4444",
    fontWeight: "700",
  },
});
