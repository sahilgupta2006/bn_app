import {
  StyleSheet,
  View,
  TouchableOpacity,
  Image,
  Alert,
} from "react-native";

import { useCallback, useState } from "react";
import { FlatList, TextInput } from "react-native-gesture-handler";
import { useTranslation } from "react-i18next";

import hashColorFromId from "../utils/hashColorFromId";
import { Checkbox } from "react-native-paper";

import AppText from "./AppText";

export default function CattleCard({
  tag_id,
  name,
  breed,
  type,
  in_milk,
  photo,
  currentMode,

  // Selection
  isSelected,
  onToggleSelect,

  // Feed
  feedData,
  feedSetter,
  dietHandler,
  manualHandler,
  fetchDietPlans,
  dietPlans,

  // Milk
  milkValue,
  onMilkChange,
}) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const [showDietPlans, setShowDietPlans] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [loadingDiets, setLoadingDiets] = useState(false);
  const [appliedColor, setAppliedColor] = useState(null);

  /* ── Toggle feed dropdown ── */
  const handleDropDown = () => {
    if (currentMode === "FEED") setExpanded((prev) => !prev);
  };

  /* ── Load diet plans inline ── */
  const handleDietPlanToggle = async () => {
    if (!showDietPlans) {
      try {
        setLoadingDiets(true);
        await fetchDietPlans();
        setShowDietPlans(true);
      } catch (error) {
        Alert.alert(
          "Error",
          error.error || error.message || "Could not reach the server"
        );
      } finally {
        setLoadingDiets(false);
      }
    } else {
      setShowDietPlans(false);
    }
  };

  /* ── Has any feed data been set? ── */
  const hasFeedData =
    feedData && Object.keys(feedData).some((k) => feedData[k] > 0);

  return (
    <TouchableOpacity
      style={[
        styles.card,
        isSelected && styles.cardSelected,
        appliedColor && { borderLeftColor: appliedColor },
      ]}
      onPress={handleDropDown}
      onLongPress={onToggleSelect}
      activeOpacity={0.85}
    >
      {/* ── TOP ROW ────────────────────────────── */}
      <View style={styles.topRow}>
        {/* Checkbox */}
        <Checkbox
          status={isSelected ? "checked" : "unchecked"}
          color="green"
          onPress={onToggleSelect}
        />

        {/* Photo */}
        <Image
          source={
            !photo || imgError
              ? require("../assets/photo_not_loaded_placeholder.jpg")
              : { uri: photo }
          }
          onError={() => setImgError(true)}
          defaultSource={require("../assets/photo_not_loaded_placeholder.jpg")}
          style={styles.photo}
          resizeMode="cover"
        />

        {/* Text content */}
        <View style={styles.textBlock}>
          <View style={styles.nameRow}>
            <AppText style={styles.name} numberOfLines={1}>
              {name}
            </AppText>
            <AppText style={styles.tagBadge}>#{tag_id}</AppText>
          </View>

          <AppText style={styles.meta}>
            {type} · {breed}
          </AppText>
        </View>

        {/* Badges */}
        <View style={styles.badgeColumn}>
          {in_milk && (
            <View style={styles.inMilkBadge}>
              <AppText style={styles.inMilkText}>{t("in_milk")}</AppText>
            </View>
          )}
          {hasFeedData && (
            <View style={styles.feedSetBadge}>
              <AppText style={styles.feedSetText}>✓</AppText>
            </View>
          )}
        </View>
      </View>

      {/* ── MILK INPUT ─────────────────────────── */}
      {currentMode === "MILK" && (
        <View style={styles.milkRow}>
          <AppText style={styles.milkLabel}>Milk (ml)</AppText>
          <TextInput
            value={milkValue && milkValue > 0 ? String(milkValue) : ""}
            onChangeText={onMilkChange}
            keyboardType="numeric"
            placeholder="0"
            placeholderTextColor="#9CA3AF"
            style={styles.milkInput}
          />
        </View>
      )}

      {/* ── FEED EXPANDED SECTION ──────────────── */}
      {currentMode === "FEED" && expanded && (
        <View style={styles.expandedSection}>
          {/* Action buttons */}
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={styles.dietBtn}
              onPress={handleDietPlanToggle}
              activeOpacity={0.7}
            >
              <AppText style={styles.dietBtnText}>
                {showDietPlans ? t("go_back") : t("apply_diet_plan")}
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.manualBtn}
              onPress={() => manualHandler(tag_id)}
              activeOpacity={0.7}
            >
              <AppText style={styles.manualBtnText}>
                {t("fill_manually")}
              </AppText>
            </TouchableOpacity>
          </View>

          {/* Loading indicator for diet plans */}
          {loadingDiets && (
            <AppText style={styles.loadingLabel}>
              {t("fetching_diet_plans")}
            </AppText>
          )}

          {/* Diet plan list */}
          {showDietPlans && (
            <View style={styles.dietPlanList}>
              {dietPlans && dietPlans.length > 0 ? (
                <FlatList
                  data={dietPlans}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  keyExtractor={(item) => item.diet_plan_id}
                  contentContainerStyle={{ paddingVertical: 4 }}
                  renderItem={({ item }) => {
                    const color = hashColorFromId(item.diet_plan_id);
                    return (
                      <TouchableOpacity
                        style={[styles.dietChip, { borderColor: color }]}
                        onPress={() => {
                          feedSetter(item, tag_id);
                          setAppliedColor(color);
                        }}
                        onLongPress={() => dietHandler(tag_id)}
                        activeOpacity={0.7}
                      >
                        <View
                          style={[styles.dietChipDot, { backgroundColor: color }]}
                        />
                        <AppText style={styles.dietChipText}>
                          {item.name}
                        </AppText>
                      </TouchableOpacity>
                    );
                  }}
                />
              ) : (
                <AppText style={styles.noDietText}>
                  {t("no_diet_plans")}
                </AppText>
              )}
            </View>
          )}
        </View>
      )}

      {/* ── Chevron indicator (feed mode) ──────── */}
      {currentMode === "FEED" && (
        <View style={styles.chevronRow}>
          <AppText style={styles.chevron}>{expanded ? "▲" : "▼"}</AppText>
        </View>
      )}
    </TouchableOpacity>
  );
}

/* ================================================================
   STYLES
   ================================================================ */
const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderLeftWidth: 4,
    borderLeftColor: "#E5E7EB",
    elevation: 1,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },

  cardSelected: {
    borderColor: "green",
    borderLeftColor: "green",
    backgroundColor: "#F0FDF4",
  },

  /* ── Top row ─────────────────────────────── */
  topRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  photo: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#E5E7EB",
    marginLeft: 4,
  },

  textBlock: {
    flex: 1,
    marginLeft: 12,
  },

  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },

  name: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1A1C1E",
    flexShrink: 1,
  },

  tagBadge: {
    fontSize: 11,
    fontWeight: "600",
    color: "#6C727A",
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: "hidden",
  },

  meta: {
    fontSize: 12,
    color: "#9CA3AF",
    marginTop: 2,
    fontWeight: "500",
  },

  badgeColumn: {
    alignItems: "flex-end",
    gap: 4,
  },

  inMilkBadge: {
    backgroundColor: "#DBEAFE",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },

  inMilkText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#1D4ED8",
    textTransform: "uppercase",
  },

  feedSetBadge: {
    backgroundColor: "#D1FAE5",
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },

  feedSetText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#059669",
  },

  /* ── Milk row ────────────────────────────── */
  milkRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },

  milkLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
  },

  milkInput: {
    width: 120,
    backgroundColor: "#F9FAFB",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    textAlign: "right",
    fontSize: 15,
    fontWeight: "700",
    color: "#1A1C1E",
  },

  /* ── Expanded feed section ───────────────── */
  expandedSection: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },

  actionRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 10,
  },

  dietBtn: {
    flex: 1,
    backgroundColor: "#DBEAFE",
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
  },

  dietBtnText: {
    color: "#1D4ED8",
    fontWeight: "700",
    fontSize: 13,
  },

  manualBtn: {
    flex: 1,
    backgroundColor: "#F3F4F6",
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
  },

  manualBtnText: {
    color: "#374151",
    fontWeight: "700",
    fontSize: 13,
  },

  loadingLabel: {
    fontSize: 12,
    color: "#6C727A",
    fontStyle: "italic",
    marginBottom: 8,
  },

  dietPlanList: {
    marginTop: 4,
  },

  dietChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1.5,
    borderRadius: 8,
    marginRight: 8,
    backgroundColor: "#FFFFFF",
    gap: 6,
  },

  dietChipDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },

  dietChipText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#1A1C1E",
  },

  noDietText: {
    color: "#9CA3AF",
    fontSize: 13,
    fontStyle: "italic",
    marginTop: 4,
  },

  /* ── Chevron ─────────────────────────────── */
  chevronRow: {
    alignItems: "center",
    marginTop: 6,
  },

  chevron: {
    fontSize: 10,
    color: "#9CA3AF",
  },
});