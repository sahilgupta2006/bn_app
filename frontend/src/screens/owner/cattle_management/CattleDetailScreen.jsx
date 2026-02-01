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

import { colors } from "../../../theme/colors";
import { theme } from "../../../theme/theme";
import FadeInView from "../../../components/animations/FadeInView";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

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
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!cattle) {
    return (
      <View style={styles.center}>
        <Text style={{color: colors.textSecondary}}>Unable to load cattle</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {/* IMAGE */}
      <FadeInView delay={100} style={styles.imageWrapper}>
        <Image
          source={
            !imageError && cattle.photo
              ? { uri: cattle.photo }
              : require("../../../assets/photo_not_loaded_placeholder.jpg")
          }
          style={styles.image}
          onError={() => setImageError(true)}
        />
      </FadeInView>

      {/* HEADER */}
      <FadeInView delay={200} style={styles.header}>
        <Text style={[styles.tag, theme.fonts.headlineMedium]}>TAG: {cattle.tag_id}</Text>
        <Text style={[styles.sub, theme.fonts.bodyLarge]}>
          {cattle.type} · {cattle.breed}
        </Text>
      </FadeInView>

      {/* DETAILS */}
      <FadeInView delay={300} style={styles.card}>
        <Detail label="Sex" value={cattle.sex} />
        <Detail label="In Milk" value={cattle.in_milk ? "Yes" : "No"} />
        <Detail label="Date of Birth" value={formatDate(cattle.dob)} />
        <Detail label="Created At" value={formatDate(cattle.created_at)} />
      </FadeInView>

      {/* ACTIONS */}
      <FadeInView delay={400}>
        <TouchableOpacity
            style={styles.editBtn}
            onPress={() =>
            navigation.navigate("EditCattle", {
                tag_id: cattle.tag_id,
                cattle: cattle,
            })
            }
        >
            <Icon name="pencil" size={20} color={colors.white} style={{marginRight: 8}} />
            <Text style={[styles.editText, theme.fonts.labelLarge]}>Edit Cattle</Text>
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
            <Icon name="delete" size={20} color={colors.error} style={{marginRight: 8}} />
            <Text style={[styles.disownText, theme.fonts.labelLarge]}>Disown Cattle</Text>
        </TouchableOpacity>
      </FadeInView>
    </ScrollView>
  );
}

const Detail = ({ label, value }) => (
  <View style={styles.row}>
    <Text style={[styles.label, theme.fonts.bodyMedium]}>{label}</Text>
    <Text style={[styles.value, theme.fonts.titleMedium]}>{value || "-"}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 20 },

  center: { flex: 1, justifyContent: "center", alignItems: "center" },

  imageWrapper: {
    width: "100%",
    aspectRatio: 4 / 3,
    borderRadius: theme.roundness,
    overflow: "hidden",
    backgroundColor: colors.surface,
    marginBottom: 20,
    elevation: 3,
  },

  image: {
    width: "100%",
    height: "100%",
  },

  header: { marginBottom: 20 },
  tag: { color: colors.textPrimary },
  sub: { color: colors.textSecondary, marginTop: 4 },

  card: {
    backgroundColor: colors.surface,
    padding: 20,
    borderRadius: theme.roundness,
    elevation: 2,
    marginBottom: 20,
  },

  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 14,
    alignItems: 'center',
  },

  label: { color: colors.textSecondary },
  value: { color: colors.textPrimary },

  editBtn: {
    backgroundColor: colors.primary,
    padding: 16,
    borderRadius: theme.roundness,
    alignItems: "center",
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 14,
    elevation: 2,
  },
  editText: { color: colors.white },

  disownBtn: {
    backgroundColor: colors.error + "20", // 20 is hex opacity ~12%
    padding: 16,
    borderRadius: theme.roundness,
    alignItems: "center",
    flexDirection: 'row',
    justifyContent: 'center',
  },
  disownText: { color: colors.error },
});
