import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  Modal,
  FlatList,
  Alert,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";

import Icon from "react-native-vector-icons/MaterialIcons";


import { cattleApi } from "../../../api/cattles";
import CattleCard from "../../../components/CattleCard";

import { dietPlanApi } from "../../../api/dietPlan";

export default function FeedMilkHomeScreen() {
  const [mode, setMode] = useState("FEED");
  const [loading, setLoading] = useState(true);
  const [cattles, setCattles] = useState([]);

  const [feedSlot, setFeedSlot] = useState("MORNING");

    // per-cattle feed data
    // key = cattle.tag_id
    const [feedState, setFeedState] = useState({});
    const [dietPlans, setDietPlans] = useState([]);

    const [dietModalVisible, setDietModalVisible] = useState(false);
    const [activeCattleTag, setActiveCattleTag] = useState(null);
    const [applyForAll, setApplyForAll] = useState(false);
    const [selectedPlanId, setSelectedPlanId] = useState(null);


    useFocusEffect(
    useCallback(() => {
        const load = async () => {
        const plans = await dietPlanApi.getAll();
        setDietPlans(plans);
        };
        load();
    }, [])
    );


  useFocusEffect(
    useCallback(() => {
      let mounted = true;

      const loadCattles = async () => {
        try {
          setLoading(true);
          const res = await cattleApi.getMyCattles();
          if (mounted) {
            setCattles(res.cattles || []);
          }
        } catch (err) {
          Alert.alert(
            "Error",
            err?.error || err?.message || "Failed to load cattles"
          );
        } finally {
          mounted && setLoading(false);
        }
      };

      loadCattles();

      return () => {
        mounted = false;
      };
    }, [])
  );

  return (
    <View style={styles.container}>
      {/* 🔀 Toggle */}
      <View style={styles.toggle}>
        <TouchableOpacity
          style={[styles.btn, mode === "FEED" && styles.active]}
          onPress={() => setMode("FEED")}
        >
          <Text style={styles.toggleText}>Feed</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.btn, mode === "MILK" && styles.active]}
          onPress={() => setMode("MILK")}
        >
          <Text style={styles.toggleText}>Milk</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.slotToggle}>
  {["MORNING", "EVENING"].map(slot => (
    <TouchableOpacity
      key={slot}
      style={[
        styles.slotBtn,
        feedSlot === slot && styles.slotActive
      ]}
      onPress={() => setFeedSlot(slot)}
    >
      <Text>{slot}</Text>
    </TouchableOpacity>
  ))}
</View>


      {/* 📋 Content */}
      <ScrollView
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <ActivityIndicator style={{ marginTop: 40 }} />
        ) : cattles.length === 0 ? (
          <Text style={styles.emptyText}>No cattles found</Text>
        ) : (
          cattles.map((c) => (
            <CattleCard
            cattle={c}
            mode={mode}
            dietPlans={dietPlans}
            feedValue={feedState[c.tag_id]}
            onChangeFeed={(value) =>
                setFeedState((prev) => ({
                ...prev,
                [c.tag_id]: value
                }))
            }
            onOpenDietModal={(tagId, currentPlanId) => {
                setActiveCattleTag(tagId);
                setSelectedPlanId(currentPlanId || null);
                setApplyForAll(false);
                setDietModalVisible(true);
            }}
            />
          ))
        )}
      </ScrollView>

      <Modal
        visible={dietModalVisible}
        transparent
        animationType="slide"
        >
        <View style={modalStyles.overlay}>
        <View style={modalStyles.modal}>

            <Text style={modalStyles.title}>Select Diet Plan</Text>

            <FlatList
            data={dietPlans}
            keyExtractor={(item) => item.diet_plan_id}
            renderItem={({ item }) => {
                const selected = selectedPlanId === item.diet_plan_id;

                return (
                <TouchableOpacity
                    style={[
                    modalStyles.planItem,
                    selected && modalStyles.planItemActive
                    ]}
                    onPress={() => setSelectedPlanId(item.diet_plan_id)}
                >
                    <Text
                    style={[
                        modalStyles.planText,
                        selected && modalStyles.planTextActive
                    ]}
                    >
                    {item.name}
                    </Text>
                </TouchableOpacity>
                );
            }}
            />

            {/* Apply to all */}
            <TouchableOpacity
            style={modalStyles.applyAllRow}
            onPress={() => setApplyForAll(!applyForAll)}
            >
            <Icon
                name={applyForAll ? "check-box" : "check-box-outline-blank"}
                size={22}
                color="#1A1C1E"
            />
            <Text style={modalStyles.applyAllText}>
                Apply to all cattles
            </Text>
            </TouchableOpacity>

            {/* Actions */}
            <View style={modalStyles.actions}>
            <TouchableOpacity
                onPress={() => setDietModalVisible(false)}
            >
                <Text style={modalStyles.cancel}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
                onPress={() => {
                if (!selectedPlanId) return;

                setFeedState((prev) => {
                    if (applyForAll) {
                    const updated = {};
                    cattles.forEach((c) => {
                        updated[c.tag_id] = {
                        mode: "PLAN",
                        planId: selectedPlanId
                        };
                    });
                    return updated;
                    }

                    return {
                    ...prev,
                    [activeCattleTag]: {
                        mode: "PLAN",
                        planId: selectedPlanId
                    }
                    };
                });

                setDietModalVisible(false);
                }}
            >
                <Text style={modalStyles.apply}>Apply</Text>
            </TouchableOpacity>
            </View>

        </View>
        </View>
        </Modal>

    </View>
  );
}

/* ---------------- Styles (SCREEN ONLY) ---------------- */

const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },

  modal: {
    backgroundColor: "#FFF",
    padding: 16,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "80%",
  },

  title: {
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 12,
  },

  planItem: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: "#F1F5F9",
    marginBottom: 8,
  },

  planItemActive: {
    backgroundColor: "#1A1C1E",
  },

  planText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1A1C1E",
  },

  planTextActive: {
    color: "#FFF",
  },

  applyAllRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
    gap: 8,
  },

  applyAllText: {
    fontSize: 13,
    fontWeight: "600",
  },

  actions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 16,
  },

  cancel: {
    fontSize: 14,
    color: "#6C727A",
  },

  apply: {
    fontSize: 14,
    fontWeight: "800",
    color: "#1A1C1E",
  },
});


const styles = StyleSheet.create({

    slotToggle: {
  flexDirection: "row",
  marginTop: 12,
  backgroundColor: "#E5E7EB",
  borderRadius: 10,
  padding: 4,
},
slotBtn: {
  flex: 1,
  paddingVertical: 10,
  alignItems: "center",
  borderRadius: 8,
},
slotActive: {
  backgroundColor: "#FFF",
},

  container: {
    flex: 1,
    padding: 16,
    backgroundColor: "#F5F7FA",
  },

  toggle: {
    flexDirection: "row",
    backgroundColor: "#E5E7EB",
    borderRadius: 12,
    padding: 4,
  },

  btn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
    borderRadius: 10,
  },

  active: {
    backgroundColor: "#FFFFFF",
  },

  toggleText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1A1C1E",
  },

  listContainer: {
    marginTop: 16,
    paddingBottom: 20,
  },

  emptyText: {
    textAlign: "center",
    marginTop: 40,
    color: "#6C727A",
    fontSize: 14,
  },
});
