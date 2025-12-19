import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
  Alert,
} from "react-native";
import { cattleApi } from "../../../api/cattles";

export default function CattleDetailScreen({ route, navigation }) {
  const { tag_id } = route.params;

  const [loading, setLoading] = useState(true);
  const [cattle, setCattle] = useState(null);

  useEffect(() => {
    fetchCattle();
  }, []);

  const fetchCattle = async () => {
    try {
      const data = await cattleApi.getByTag(tag_id);
      setCattle(data);
    } catch (err) {
      Alert.alert("Error", err.error || "Failed to load cattle");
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

  if (!cattle) {
    return (
      <View style={styles.center}>
        <Text>Unable to load cattle</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <Text style={styles.tag}>{cattle.tag_id}</Text>
        <Text style={styles.sub}>
          {cattle.type} · {cattle.breed}
        </Text>
      </View>

      {/* DETAILS */}
      <View style={styles.card}>
        <Detail label="Sex" value={cattle.sex} />
        <Detail label="In Milk" value={cattle.in_milk ? "Yes" : "No"} />
        <Detail label="Date of Birth" value={cattle.dob} />
        <Detail label="Created At" value={cattle.created_at?.split("T")[0]} />
      </View>

      {/* ACTIONS */}
      <TouchableOpacity
        style={styles.editBtn}
        onPress={() =>
          navigation.navigate("EditCattle", { tag_id: cattle.tag_id , cattle: cattle })
        }
      >
        <Text style={styles.editText}>Edit Cattle</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.disownBtn}
        onPress={() =>
          Alert.alert(
            "Disown Cattle",
            "Are you sure you want to disown this cattle?",
            [
              { text: "Cancel", style: "cancel" },
              {
                text: "Disown",
                style: "destructive",
                onPress: async () => {
                  try {
                    await cattleApi.disownCattle(cattle.tag_id);
                    navigation.goBack();
                  } catch (err) {
                    Alert.alert("Error", err.error || "Failed to disown");
                  }
                },
              },
            ]
          )
        }
      >
        <Text style={styles.disownText}>Disown Cattle</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const Detail = ({ label, value }) => (
  <View style={styles.row}>
    <Text style={styles.label}>{label}</Text>
    <Text style={styles.value}>{value || "-"}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F7FA", padding: 20 },

  center: { flex: 1, justifyContent: "center", alignItems: "center" },

  header: { marginBottom: 20 },
  tag: { fontSize: 24, fontWeight: "800" },
  sub: { fontSize: 14, color: "#6C727A", marginTop: 4 },

  card: {
    backgroundColor: "#FFF",
    padding: 20,
    borderRadius: 16,
  },

  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 14,
  },

  label: { fontSize: 13, color: "#6C727A", fontWeight: "600" },
  value: { fontSize: 14, fontWeight: "700" },

  editBtn: {
    marginTop: 30,
    backgroundColor: "#1A1C1E",
    padding: 16,
    borderRadius: 16,
    alignItems: "center",
  },
  editText: { color: "#FFF", fontWeight: "800" },

  disownBtn: {
    marginTop: 14,
    backgroundColor: "#FFEBEB",
    padding: 16,
    borderRadius: 16,
    alignItems: "center",
  },
  disownText: { color: "#FF5252", fontWeight: "800" },
});
