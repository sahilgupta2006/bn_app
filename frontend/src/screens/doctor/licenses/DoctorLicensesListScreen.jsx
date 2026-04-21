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
import AppText from "../../../components/AppText";

import { useFocusEffect } from "@react-navigation/native";
import { useTranslation } from "react-i18next";

export default function DoctorLicensesListScreen({ navigation }) {
  const { t } = useTranslation();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchLicenses = async () => {
    try {
      const data = await doctorLicensesApi.getAll();
      setItems(data || []);
    } catch (err) {
      Alert.alert("Error", err?.error || t('failed_load_licenses'));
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
    Alert.alert(t('delete_license'), t('are_you_sure'), [
      { text: t('cancel'), style: "cancel" },
      {
        text: t('delete'),
        style: "destructive",
        onPress: async () => {
          try {
            await doctorLicensesApi.delete(type);
            fetchLicenses();
          } catch (err) {
            Alert.alert("Error", err?.error || t('failed_delete_license'));
          }
        },
      },
    ]);
  };

  const openPdf = async (url) => {
    if (!url) {
      Alert.alert("Error", t('no_document'));
      return;
    }

    const supported = await Linking.canOpenURL(url);
    if (!supported) {
      Alert.alert("Error", t('cannot_open_doc'));
      return;
    }

    Linking.openURL(url);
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
      keyExtractor={(i) => i.type}
      contentContainerStyle={{ padding: 20 }}
      ListHeaderComponent={
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => navigation.navigate("AddDoctorLicense")}
        >
          <AppText style={styles.addText}>{t('add_license_btn')}</AppText>
        </TouchableOpacity>
      }
      renderItem={({ item }) => (
        <View style={styles.card}>
          {/* LEFT */}
          <View style={{ flex: 1 }}>
            <AppText style={styles.title}>{item.type}</AppText>
            <AppText style={styles.status}>
              {t('status_colon')}{item.verification_status}
            </AppText>

            {/* PDF PREVIEW */}
            <TouchableOpacity
              style={styles.pdfBox}
              onPress={() => openPdf(item.license_photo)}
            >
              <AppText style={styles.pdfIcon}>📄</AppText>
              <AppText style={styles.pdfText}>{t('view_license_doc')}</AppText>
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
              <AppText style={styles.edit}>{t('edit')}</AppText>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => deleteLicense(item.type)}>
              <AppText style={styles.delete}>{t('delete')}</AppText>
            </TouchableOpacity>
          </View>
        </View>
      )}
      ListEmptyComponent={
        <AppText style={styles.empty}>{t('no_licenses_added')}</AppText>
      }
    />
  );
}

/* ---------------- STYLES ---------------- */
const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center" },

  addBtn: {
    backgroundColor: "#1A1C1E",
    padding: 16,
    borderRadius: 14,
    marginBottom: 20,
    alignItems: "center",
  },
  addText: { color: "#FFF", fontWeight: "700" },

  card: {
    backgroundColor: "#FFF",
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
  },

  title: { fontWeight: "800", fontSize: 15 },
  status: { marginTop: 4, color: "#6C727A", fontSize: 12 },

  pdfBox: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F1F5F9",
    padding: 10,
    borderRadius: 10,
  },
  pdfIcon: { fontSize: 18, marginRight: 8 },
  pdfText: { fontSize: 13, fontWeight: "600" },

  row: {
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginLeft: 12,
  },

  edit: { color: "#2563EB", fontWeight: "700", marginBottom: 6 },
  delete: { color: "#EF4444", fontWeight: "700" },

  empty: {
    textAlign: "center",
    marginTop: 40,
    color: "#6C727A",
  },
});
