import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
} from "react-native";
import { cattleApi } from "../../../api/cattles";

import AppText from "../../../components/AppText";


export default function CattleDetailScreen({ route, navigation }) {
  const { tag_id } = route.params;

  const [loading, setLoading] = useState(true);
  const [cattle, setCattle] = useState(null);
  const [imageError, setImageError] = useState(false);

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

  const formatDate = (dateStr) => {
    if (!dateStr) return "-";
    return dateStr.split("T")[0]; // YYYY-MM-DD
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
        <AppText>Unable to load cattle</AppText>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {/* IMAGE */}
      <View style={styles.imageWrapper}>
        <Image
          source={
            !imageError && cattle.photo
              ? { uri: cattle.photo }
              : require("../../../assets/photo_not_loaded_placeholder.jpg")
          }
          style={styles.image}
          onError={() => setImageError(true)}
        />
      </View>

      {/* HEADER */}
      <View style={styles.header}>
        <AppText style={styles.tag}>{cattle.name} [TAG: {cattle.tag_id}]</AppText>
        <AppText style={styles.sub}>
          {cattle.type} · {cattle.breed}
        </AppText>
      </View>

      {/* DETAILS */}
      <View style={styles.card}>
        {/* <Detail label="Sex" value={cattle.sex} /> */}
        <Detail label="In Milk" value={cattle.in_milk ? "Yes" : "No"} />
        <Detail label="Date of Birth" value={formatDate(cattle.dob)} />
        <Detail label="Created At" value={formatDate(cattle.created_at)} />
      </View>

      {/* ACTIONS */}
      <TouchableOpacity
        style={styles.editBtn}
        onPress={() =>
          navigation.navigate("EditCattle", {
            tag_id: cattle.tag_id,
            cattle: cattle,
          })
        }
      >
        <AppText style={styles.editText}>Edit Cattle</AppText>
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
        <AppText style={styles.disownText}>Disown Cattle</AppText>
      </TouchableOpacity>
    </ScrollView>
  );
}

const Detail = ({ label, value }) => (
  <View style={styles.row}>
    <AppText style={styles.label}>{label}</AppText>
    <AppText style={styles.value}>{value || "-"}</AppText>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F7FA", padding: 20 },

  center: { flex: 1, justifyContent: "center", alignItems: "center" },

  imageWrapper: {
    width: "100%",
    aspectRatio: 4 / 3,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#E2E8F0",
    marginBottom: 20,
  },

  image: {
    width: "100%",
    height: "100%",
  },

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
    marginBottom: 200
  },
  disownText: { color: "#FF5252", fontWeight: "800" },
});
