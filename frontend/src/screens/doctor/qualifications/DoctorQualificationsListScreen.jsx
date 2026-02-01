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
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

import { colors } from "../../../theme/colors";
import { theme } from "../../../theme/theme";
import FadeInView from "../../../components/animations/FadeInView";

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
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={{flex: 1, backgroundColor: colors.background}}>
    <FlatList
      data={items}
      keyExtractor={(i) => String(i.id)}
      contentContainerStyle={{ padding: 20 }}
      ListHeaderComponent={
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => navigation.navigate("AddDoctorQualification")}
        >
          <Text style={styles.addText}>+ Add Qualification</Text>
        </TouchableOpacity>
      }
      renderItem={({ item, index }) => (
        <FadeInView delay={index * 100}>
        <View style={styles.card}>
          {/* LEFT */}
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>
              {item.degree_qualification}
            </Text>
            <Text style={styles.sub}>
              {item.institution}
            </Text>

            {/* PDF PREVIEW */}
            <TouchableOpacity
              style={styles.pdfPreview}
              onPress={() => Linking.openURL(item.proof_document)}
            >
              <Icon name="file-pdf-box" size={24} color={colors.textPrimary} style={{ marginRight: 10 }} />
              <Text style={styles.pdfText}>
                View uploaded document
              </Text>
            </TouchableOpacity>
          </View>

          {/* RIGHT */}
          <TouchableOpacity onPress={() => deleteItem(item.id)} style={{justifyContent: 'center', paddingLeft: 10}}>
            <Icon name="trash-can-outline" size={24} color={colors.error} />
          </TouchableOpacity>
        </View>
        </FadeInView>
      )}
    />
    </View>
  );
}

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.background,
  },

  addBtn: {
    backgroundColor: colors.primary,
    padding: 16,
    borderRadius: theme.roundness,
    marginBottom: 20,
    alignItems: "center",
  },

  addText: {
    color: colors.white,
    fontWeight: "700",
  },

  card: {
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: colors.border,
    elevation: 1,
  },

  title: {
    fontWeight: "800",
    fontSize: 16,
    color: colors.textPrimary,
  },

  sub: {
    color: colors.gray,
    marginTop: 2,
    marginBottom: 10,
  },

  pdfPreview: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },

  pdfText: {
    fontWeight: "600",
    color: colors.textPrimary,
  },
});
