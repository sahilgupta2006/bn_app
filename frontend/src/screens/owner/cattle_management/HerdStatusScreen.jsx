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

import AppText from "../../../components/AppText";
import { useTranslation } from "react-i18next";

const CattleCard = ({ item, navigation, onDisown }) => {
  const { t } = useTranslation();
  const [imageFailed, setImageFailed] = useState(false);

  const imageSource =
    !imageFailed && item.photo
      ? { uri: item.photo }
      : require("../../../assets/photo_not_loaded_placeholder.jpg");

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() =>
        navigation.navigate("CattleDetail", {
          tag_id: item.tag_id,
        })
      }
    >
      {/* LEFT: IMAGE */}
      <Image
        source={imageSource}
        style={styles.cattleImage}
        onError={() => setImageFailed(true)}
      />

      {/* MIDDLE: INFO */}
      <View style={{ flex: 1, marginLeft: 12 }}>
        <AppText style={styles.tag}>{item.name} [TAG: {item.tag_id || t('n_a')}]</AppText>
        <AppText style={styles.meta}>
          {item.type} • {item.breed}
        </AppText>
      </View>

      {/* RIGHT: ACTIONS */}
      <View style={{ alignItems: "flex-end" }}>
        <TouchableOpacity
          onPress={() =>
            navigation.navigate("EditCattle", {
              tag_id: item.tag_id,
              cattle: item,
            })
          }
        >
          <AppText style={styles.edit}>{t('edit')}</AppText>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => onDisown(item.tag_id)}>
          <AppText style={styles.remove}>{t('disown')}</AppText>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};


export default function HerdStatusScreen({ navigation }) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [cattles, setCattles] = useState([]);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [offset, setOffset] = useState(0);
  const LIMIT = 20;

  const fetchCattles = async (silent = false, isLoadMore = false) => {
    if (!silent && !isLoadMore) setLoading(true);
    try {
      const currentOffset = isLoadMore ? offset : 0;
      const res = await cattleApi.getMyCattles(LIMIT, currentOffset);
      const newCattles = res.cattles || [];
      
      if (isLoadMore) {
        setCattles(prev => [...prev, ...newCattles]);
      } else {
        setCattles(newCattles);
      }
      
      setHasMore(res.hasMore);
      setOffset(currentOffset + LIMIT);
    } catch (err) {
      Alert.alert("Error", err.error || t('failed_load_herd'));
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchCattles(true);
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchCattles(true, false);
  };

  const handleLoadMore = () => {
    if (!loadingMore && hasMore && !loading && !refreshing) {
      setLoadingMore(true);
      fetchCattles(true, true);
    }
  };

  const disownCattle = (tag_id) => {
    Alert.alert(
        t('remove_cattle'),
        t('sure_remove_cattle'),
        [
        { text: t('cancel'), style: "cancel" },
        {
            text: t('remove'),
            style: "destructive",
            onPress: async () => {
            try {
                await cattleApi.disownCattle(tag_id);
                fetchCattles(true, false);
            } catch (err) {
                Alert.alert("Error", err.error || t('failed_remove_cattle'));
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
          <AppText style={styles.addText}>{t('add_new_cattle')}</AppText>
        </TouchableOpacity>
      }
      renderItem={({ item }) => (
        // inside renderItem
        <CattleCard
        item={item}
        navigation={navigation}
        onDisown={disownCattle}
      />
      )}
      ListEmptyComponent={
        <AppText style={styles.empty}>{t('no_cattle_registered')}</AppText>
      }
      onEndReached={handleLoadMore}
      onEndReachedThreshold={0.5}
      ListFooterComponent={
        loadingMore ? (
          <ActivityIndicator size="small" color="#1A1C1E" style={{ marginVertical: 16 }} />
        ) : null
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

  cattleImage: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: "#E2E8F0",
  },

});
