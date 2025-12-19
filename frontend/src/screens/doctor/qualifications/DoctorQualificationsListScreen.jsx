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
import { doctorQualificationsApi } from "../../../api/doctorQualificationsApi";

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

  useEffect(() => {
    fetchData();
  }, []);

  const deleteItem = async (id) => {
    await doctorQualificationsApi.delete(id);
    fetchData();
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
          <Text style={styles.addText}>+ Add Qualification</Text>
        </TouchableOpacity>
      }
      renderItem={({ item }) => (
        <View style={styles.card}>
          <View>
            <Text style={styles.title}>{item.degree_qualification}</Text>
            <Text>{item.institution}</Text>
          </View>

          <TouchableOpacity onPress={() => deleteItem(item.id)}>
            <Text style={styles.delete}>Delete</Text>
          </TouchableOpacity>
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
  title: { fontWeight: "800" },
  delete: { color: "#EF4444", fontWeight: "700" },
});
