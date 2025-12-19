import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { cattleApi } from "../../../api/cattles";
import { useFocusEffect } from "@react-navigation/native";

export default function HerdStatusScreen({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [cattles, setCattles] = useState([]);

  const fetchCattles = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await cattleApi.getMyCattles();
      setCattles(data.cattles || []);
    } catch (err) {
      Alert.alert("Error", err.error || "Failed to load herd");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchCattles(true);
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchCattles(true);
  };

  const disownCattle = (tag_id) => {
    Alert.alert(
        "Remove Cattle",
        "Are you sure you want to remove this cattle?",
        [
        { text: "Cancel", style: "cancel" },
        {
            text: "Remove",
            style: "destructive",
            onPress: async () => {
            try {
                await cattleApi.disownCattle(tag_id);
                fetchCattles(true);
            } catch (err) {
                Alert.alert("Error", err.error || "Failed to remove cattle");
            }
            },
        },
        ]
    );
    };


  if (loading && !cattles.length) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <FlatList
      data={cattles}
      keyExtractor={(item) => item.tag_id}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
      contentContainerStyle={{ padding: 20 }}
      ListHeaderComponent={
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => navigation.navigate("AddCattle")}
        >
          <Text style={styles.addText}>+ Add New Cattle</Text>
        </TouchableOpacity>
      }
      renderItem={({ item }) => (
        // inside renderItem

        <TouchableOpacity
            style={styles.card}
            onPress={() =>
            navigation.navigate("CattleDetail", {
                tag_id: item.tag_id,
            })
            }
        >
        <View>
            <Text style={styles.tag}>{item.tag_id}</Text>
            <Text style={styles.meta}>
            {item.breed} · {item.sex}
            </Text>
        </View>

        <View style={{ flexDirection: "row", gap: 12 }}>
            <TouchableOpacity
            onPress={() =>
                navigation.navigate("EditCattle", {
                tag_id: item.tag_id,
                cattle: item,
                })
            }
            >
            <Text style={styles.edit}>Edit</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => disownCattle(item.tag_id)}>
            <Text style={styles.remove}>Disown</Text>
            </TouchableOpacity>
        </View>
        </TouchableOpacity>

      )}
      ListEmptyComponent={
        <Text style={styles.empty}>No cattle registered yet</Text>
      }
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center" },

  addButton: {
    backgroundColor: "#1A1C1E",
    padding: 16,
    borderRadius: 16,
    alignItems: "center",
    marginBottom: 20,
  },
  addText: { color: "#FFF", fontWeight: "800" },

  card: {
    backgroundColor: "#FFF",
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  tag: { fontSize: 16, fontWeight: "800" },
  meta: { fontSize: 12, color: "#6C727A", marginTop: 4 },
  remove: { color: "#FF5252", fontWeight: "700" },

  empty: { textAlign: "center", marginTop: 40, color: "#6C727A" },
});
