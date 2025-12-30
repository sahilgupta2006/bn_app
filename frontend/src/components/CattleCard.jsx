import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Image } from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";

const CattleCard = ({ cattle, mode, dietPlans, feedValue, onChangeFeed, onOpenDietModal }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <View style={styles.cattleCard}>
      {/* 🔝 Header row */}
      <View style={styles.row}>
        <Image source={{ uri: cattle.photo }} style={styles.cattleImage} />

        <View style={{ flex: 1 }}>
          <Text style={styles.tag}>{cattle.tag_id}</Text>
          <Text style={styles.meta}>
            {cattle.breed} • {cattle.sex}
          </Text>
        </View>

        {cattle.in_milk && (
          <View style={styles.inMilkBadge}>
            <Text style={styles.inMilkText}>In Milk</Text>
          </View>
        )}

        <TouchableOpacity
        onPress={() => {
            const next = !expanded;
            setExpanded(next);

            // 👇 initialize default feed state on first open
            if (next && !feedValue) {
            onChangeFeed({
                mode: "PLAN",
                planId: dietPlans?.[0]?.diet_plan_id || null,
            });
            }
        }}
        >

          <Icon
            name={expanded ? "expand-less" : "expand-more"}
            size={26}
            color="#1A1C1E"
          />
        </TouchableOpacity>
      </View>

      {/* 🔽 Expanded section */}
      {/* 🔽 Expanded section */}
        {expanded && mode === "FEED" && (
        <View style={styles.expanded}>
            <View style={styles.feedChoiceRow}>
            <TouchableOpacity
                style={[
                styles.feedChoiceBtn,
                (!feedValue || feedValue.mode === "PLAN") && styles.feedChoiceActive
                ]}
                onPress={() =>
                onChangeFeed({
                    mode: "PLAN",
                    planId: feedValue?.planId ?? null
                })
                }
            >
                <Text style={styles.feedChoiceText}>Diet Plan</Text>
            </TouchableOpacity>

            <TouchableOpacity
                style={[
                styles.feedChoiceBtn,
                feedValue?.mode === "MANUAL" && styles.feedChoiceActive
                ]}
                onPress={() =>
                onChangeFeed({
                    mode: "MANUAL",
                    manualValues: {}
                })
                }
            >
                <Text style={styles.feedChoiceText}>Manual</Text>
            </TouchableOpacity>
            </View>

            {/* 🔍 Selected summary */}
            {feedValue?.mode === "PLAN" && feedValue?.planId && (
            <Text style={styles.selectedText}>
                Selected plan:{" "}
                {
                dietPlans.find(
                    (p) => p.diet_plan_id === feedValue.planId
                )?.name || "Unknown"
                }
            </Text>
            )}

            {feedValue?.mode === "MANUAL" && (
            <Text style={styles.selectedText}>
                Manual feed entry selected
            </Text>
            )}

            {/* Open modal */}
            {(!feedValue || feedValue.mode === "PLAN") && (
            <TouchableOpacity
                style={styles.selectPlanBtn}
                onPress={() =>
                    onOpenDietModal(cattle.tag_id, feedValue?.planId)
                }
                >
                <Text style={styles.selectPlanText}>
                    {feedValue?.planId ? "Change Diet Plan" : "Select Diet Plan"}
                </Text>
                </TouchableOpacity>

            )}
        </View>
        )}

    </View>
  );
};

export default CattleCard;

/* ---------- Styles ---------- */
const styles = StyleSheet.create({

    selectedText: {
  marginTop: 8,
  fontSize: 12,
  fontWeight: "600",
  color: "#4B5563",
},

    selectPlanBtn: {
  marginTop: 10,
  paddingVertical: 12,
  borderRadius: 10,
  backgroundColor: "#1A1C1E",
  alignItems: "center",
},

selectPlanText: {
  color: "#FFF",
  fontSize: 13,
  fontWeight: "700",
},

    feedChoiceRow: {
  flexDirection: "row",
  backgroundColor: "#E5E7EB",
  borderRadius: 10,
  padding: 4,
  marginTop: 8,
},

feedChoiceBtn: {
  flex: 1,
  paddingVertical: 10,
  alignItems: "center",
  borderRadius: 8,
},

feedChoiceActive: {
  backgroundColor: "#FFFFFF",
},

feedChoiceText: {
  fontSize: 13,
  fontWeight: "600",
  color: "#374151",
},

feedChoiceTextActive: {
  color: "#1A1C1E",
  fontWeight: "700",
},

  cattleCard: {
    backgroundColor: "#FFF",
    padding: 12,
    borderRadius: 14,
    marginBottom: 12,
    elevation: 2,
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
  },

  cattleImage: {
    width: 56,
    height: 56,
    borderRadius: 8,
    marginRight: 12,
  },

  tag: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1A1C1E",
  },

  meta: {
    fontSize: 12,
    color: "#6C727A",
    marginTop: 2,
  },

  inMilkBadge: {
    backgroundColor: "#E0F2FE",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 6,
  },

  inMilkText: {
    fontSize: 11,
    color: "#0284C7",
    fontWeight: "600",
  },

  expanded: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderColor: "#E5E7EB",
  },

  placeholder: {
    fontSize: 12,
    color: "#6C727A",
  },
});
