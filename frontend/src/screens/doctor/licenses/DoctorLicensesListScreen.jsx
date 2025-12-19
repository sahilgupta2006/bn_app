import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { doctorLicensesApi } from "../../../api/doctorLicensesApi";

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

  useEffect(() => {
    fetchLicenses();
  }, []);

  const deleteLicense = async (type) => {
    Alert.alert("Delete License", "Are you sure?", [
      { text: "Cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await doctorLicensesApi.delete(type);
          fetchLicenses();
        },
      },
    ]);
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
          <Text style={styles.addText}>+ Add License</Text>
        </TouchableOpacity>
      }
      renderItem={({ item }) => (
        <View style={styles.card}>
          <View>
            <Text style={styles.title}>{item.type}</Text>
            <Text >Status: {item.verification_status}</Text>
          </View>

          <View style={styles.row}>
            <TouchableOpacity
              onPress={() =>
                navigation.navigate("EditDoctorLicense", { license: item })
              }
            >
              <Text style={styles.edit}>Edit</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => deleteLicense(item.type)}>
              <Text style={styles.delete}>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    />
  );
}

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
  row: { flexDirection: "row", gap: 12 },
  edit: { color: "#2563EB", fontWeight: "700" },
  delete: { color: "#EF4444", fontWeight: "700" },
});
