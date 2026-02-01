import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  Image,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { cattleApi } from "../../../api/cattles";
import { useFocusEffect } from "@react-navigation/native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

import { colors } from "../../../theme/colors";
import { theme } from "../../../theme/theme";
import FadeInView from "../../../components/animations/FadeInView";

const CattleCard = ({ item, navigation, onDisown }) => {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <View
      style={styles.card}
    >
      <TouchableOpacity
        style={{ flexDirection: "row", alignItems: "center", flex: 1 }}
        onPress={() =>
          navigation.navigate("CattleDetail", {
            tag_id: item.tag_id,
          })
        }
      >
        {/* LEFT: IMAGE */}
        {!imageFailed && item.photo ? (
          <Image
            source={{ uri: item.photo }}
            style={styles.cattleImage}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <View style={[styles.cattleImage, { justifyContent: 'center', alignItems: 'center' }]}>
            <Icon name="cow" size={32} color={colors.gray} />
          </View>
        )}

        {/* MIDDLE: INFO */}
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.tag}>TAG: {item.tag_id}</Text>
          <Text style={styles.meta}>
            {item.breed} · {item.sex}
          </Text>
        </View>
      </TouchableOpacity>

      {/* RIGHT: ACTIONS */}
      <View style={{ alignItems: "flex-end" }}>
        <TouchableOpacity
          onPress={() =>
            navigation.navigate("EditCattle", {
              tag_id: item.tag_id,
              cattle: item,
            })
          }
          style={{ marginBottom: 12 }}
        >
          <Icon name="pencil" size={20} color={colors.primary} />
        </TouchableOpacity>

        <TouchableOpacity onPress={() => onDisown(item.tag_id)}>
          <Icon name="delete" size={20} color={colors.error} />
        </TouchableOpacity>
      </View>
    </View>
  );
};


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
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={{flex: 1, backgroundColor: colors.background}}>
    <FlatList
      data={cattles}
      keyExtractor={(item) => item.tag_id}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />
      }
      contentContainerStyle={{ padding: 20 }}
      ListHeaderComponent={
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => navigation.navigate("AddCattle")}
        >
          <Icon name="plus" size={20} color={colors.white} style={{marginRight: 8}} />
          <Text style={styles.addText}>Add New Cattle</Text>
        </TouchableOpacity>
      }
      renderItem={({ item, index }) => (
        <FadeInView delay={index * 100}>
        <CattleCard
        item={item}
        navigation={navigation}
        onDisown={disownCattle}
        />
        </FadeInView>
      )}
      ListEmptyComponent={
        <Text style={styles.empty}>No cattle registered yet</Text>
      }
    />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: colors.background },

  addButton: {
    backgroundColor: colors.primary,
    padding: 16,
    borderRadius: theme.roundness,
    alignItems: "center",
    marginBottom: 20,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  addText: { color: colors.white, fontWeight: "800" },

  card: {
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    elevation: 1,
  },
  tag: { fontSize: 16, fontWeight: "800", color: colors.textPrimary },
  meta: { fontSize: 12, color: colors.gray, marginTop: 4 },
  
  empty: { textAlign: "center", marginTop: 40, color: colors.gray },

  cattleImage: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },

});
