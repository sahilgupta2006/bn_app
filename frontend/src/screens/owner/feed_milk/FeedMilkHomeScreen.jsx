import {
  StyleSheet,
  View,
  TouchableOpacity,
  FlatList,
  TextInput,
  Alert,
  ActivityIndicator,
} from "react-native";

import BottomSheet, { BottomSheetScrollView } from "@gorhom/bottom-sheet";

import CattleCard from "../../../components/CattleCard";

import {
  useCallback,
  useState,
  useRef,
  useMemo,
  useLayoutEffect,
  useEffect,
} from "react";
import { useFocusEffect } from "@react-navigation/native";
import { cattleApi } from "../../../api/cattles";
import { dietPlanApi } from "../../../api/dietPlan";
import DateTimePicker from "@react-native-community/datetimepicker";
import { cattleFeedApi } from "../../../api/cattleFeed";
import getIndex from "../../../utils/feedConsttMapping";
import { Picker } from "@react-native-picker/picker";
import { Checkbox } from "react-native-paper";

import AppText from "../../../components/AppText";

import { cattleMilkApi } from "../../../api/cattleMilk";
import { useTranslation } from "react-i18next";

/* ────────────────────────────────────────────────────────────
   Feed form schema – defines the nutrient groups & fields
   shown inside the bottom sheet manual-entry form.
   ──────────────────────────────────────────────────────────── */
const FEED_FORM_SCHEMA = (t) => [
  {
    nutrient: t("fibre"),
    fields: [
      { key: "Grass", label: t("grass_g") },
      { key: "Hay", label: t("maize_fodder_g") },
      { key: "Straw", label: t("sorghum_fodder_g") },
      { key: "Silage", label: t("silage_g") },
    ],
  },
  {
    nutrient: t("energy_concentrates"),
    fields: [
      { key: "Grains", label: t("grains_g") },
      { key: "Maize", label: t("maize_g") },
      { key: "Sorghum", label: t("sorghum_g") },
    ],
  },
  {
    nutrient: t("protein"),
    fields: [
      { key: "Soybean", label: t("soybean_g") },
      { key: "Groundnut Cake", label: t("groundnut_cake_g") },
      { key: "Rice Bran", label: t("rice_bran_g") },
      { key: "Molasses", label: t("molasses_g") },
    ],
  },
  {
    nutrient: t("other_essentials"),
    fields: [
      { key: "Water", label: t("water_g") },
      { key: "Minerals Concentrate", label: t("minerals_concentrate_g") },
    ],
  },
  {
    nutrient: t("cattle_feed"),
    fields: [{ key: "Cattle Feed", label: t("cattle_feed_g") }],
  },
];

/* ────────────────────────────────────────────────────────────
   Helper — format Date → "YYYY-MM-DD"
   ──────────────────────────────────────────────────────────── */
const formatDate = (d) => {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

/* ────────────────────────────────────────────────────────────
   Helper — flatten a diet plan's nutrients into a flat map
   ──────────────────────────────────────────────────────────── */
const flattenDietPlan = (dietPlan) => {
  const nutrients = dietPlan.nutrients || {};
  const flat = {};
  for (const categories of Object.values(nutrients)) {
    for (const [category, qty] of Object.entries(categories)) {
      flat[category] = qty;
    }
  }
  return flat;
};

/* ================================================================
   COMPONENT
   ================================================================ */
export default function FeedMilkHomeScreen({ navigation }) {
  const { t } = useTranslation();

  // ── core state ──
  const [currentMode, setCurrentMode] = useState("FEED"); // "FEED" | "MILK"
  const [currentSlot, setCurrentSlot] = useState("MORNING");
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  // ── data ──
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [cattles, setCattles] = useState([]);
  const [cattleFeeds, setCattleFeeds] = useState({}); // { tag_id: { Grass: 500, … } }
  const [cattleMilk, setCattleMilk] = useState({}); // { tag_id: 2500 }
  const [dietPlans, setDietPlans] = useState(null);

  // ── selection ──
  const [selectedCattles, setSelectedCattles] = useState(() => new Set());

  // ── bottom sheet ──
  const bottomSheetRef = useRef(null);
  const snapPoints = useMemo(() => ["90%"], []);
  const [sheetMode, setSheetMode] = useState(null);
  // "SINGLE_MANUAL" | "BATCH_MANUAL" | "BATCH_DIET" | null
  const [sheetTargetTag, setSheetTargetTag] = useState(null); // for single manual

  // ── batch milk input ──
  const [batchMilkValue, setBatchMilkValue] = useState("");

  /* ──────────────────────────────────────────────────────
     Header submit button
     ────────────────────────────────────────────────────── */
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          onPress={handleSubmit}
          style={{ marginRight: 12 }}
          activeOpacity={0.7}
        >
          <AppText style={{ color: "white", fontSize: 16, fontWeight: "600" }}>
            {t("submit")}
          </AppText>
        </TouchableOpacity>
      ),
    });
  }, [navigation, currentMode, cattleFeeds, cattleMilk, date, currentSlot]);

  /* ──────────────────────────────────────────────────────
     DATA FETCHING — parallel, fast, clean
     ────────────────────────────────────────────────────── */
  const fetchCattles = useCallback(async () => {
    setLoading(true);
    try {
      const result = await cattleApi.getMyCattles();
      const list = result.cattles || [];
      setCattles(list);

      const fDate = formatDate(date);

      // Fire ALL feed + milk requests in parallel
      const logResults = await Promise.all(
        list.map(async (cattle) => {
          const [feedLogs, milkLog] = await Promise.all([
            cattleFeedApi.getFeedLogs(cattle.tag_id, {
              feed_slot: currentSlot,
              date: fDate,
            }),
            cattleMilkApi.getMilkLogs(cattle.tag_id, {
              date: fDate,
              time_of_day: currentSlot,
            }),
          ]);

          const feedMap = {};
          for (const obj of feedLogs) {
            feedMap[obj.name] = obj.quantity_g;
          }

          return {
            tag_id: cattle.tag_id,
            feed: feedMap,
            milk: milkLog.quantity_ml || 0,
          };
        })
      );

      const feeds = {};
      const milks = {};
      for (const r of logResults) {
        feeds[r.tag_id] = r.feed;
        milks[r.tag_id] = r.milk;
      }

      setCattleFeeds(feeds);
      setCattleMilk(milks);
    } catch (error) {
      Alert.alert(
        t("err_fetch_cattles"),
        error.error || error.message || t("err_server")
      );
    } finally {
      setLoading(false);
    }
  }, [date, currentSlot]);

  useFocusEffect(
    useCallback(() => {
      fetchCattles();
    }, [fetchCattles])
  );

  /* ──────────────────────────────────────────────────────
     DATE CHANGE
     ────────────────────────────────────────────────────── */
  const onDateChange = (_, selectedDate) => {
    setShowDatePicker(false);
    if (selectedDate) setDate(selectedDate);
  };

  /* ──────────────────────────────────────────────────────
     DIET PLANS
     ────────────────────────────────────────────────────── */
  const fetchDietPlans = async () => {
    try {
      const plans = await dietPlanApi.getAll();
      setDietPlans(plans);
      return plans;
    } catch (error) {
      Alert.alert(
        t("err_fetch_diet_plans"),
        error.message || t("err_server")
      );
      return null;
    }
  };

  /* ──────────────────────────────────────────────────────
     SINGLE-CATTLE ACTIONS (from CattleCard)
     ────────────────────────────────────────────────────── */
  const handleSingleManual = (tag_id) => {
    setSheetTargetTag(tag_id);
    setSheetMode("SINGLE_MANUAL");
    bottomSheetRef.current?.snapToIndex(0);
  };

  const handleSingleDiet = async (tag_id) => {
    setSheetTargetTag(tag_id);
    await fetchDietPlans();
    setSheetMode("SINGLE_MANUAL");
    bottomSheetRef.current?.snapToIndex(0);
  };

  const applySingleDiet = (dietPlan, tag_id) => {
    const flat = flattenDietPlan(dietPlan);
    setCattleFeeds((prev) => ({ ...prev, [tag_id]: flat }));
  };

  /* ──────────────────────────────────────────────────────
     BATCH ACTIONS (from top bar)
     ────────────────────────────────────────────────────── */
  const handleBatchDiet = async () => {
    if (selectedCattles.size === 0) return;
    const plans = await fetchDietPlans();
    if (!plans) return;
    setSheetMode("BATCH_DIET");
    bottomSheetRef.current?.snapToIndex(0);
  };

  const applyBatchDiet = (dietPlan) => {
    const flat = flattenDietPlan(dietPlan);
    setCattleFeeds((prev) => {
      const next = { ...prev };
      for (const tag of selectedCattles) {
        next[tag] = { ...flat };
      }
      return next;
    });
    bottomSheetRef.current?.close();
  };

  const handleBatchManual = () => {
    if (selectedCattles.size === 0) return;
    setSheetMode("BATCH_MANUAL");
    bottomSheetRef.current?.snapToIndex(0);
  };

  const handleBatchMilkApply = () => {
    const n = Number(batchMilkValue) || 0;
    if (n <= 0) return;
    setCattleMilk((prev) => {
      const next = { ...prev };
      for (const tag of selectedCattles) {
        next[tag] = n;
      }
      return next;
    });
    setBatchMilkValue("");
    Alert.alert(t("success_label"), `Applied ${n} ml to ${selectedCattles.size} cattle`);
  };

  /* ──────────────────────────────────────────────────────
     SELECT ALL / DESELECT ALL
     ────────────────────────────────────────────────────── */
  const allSelected =
    cattles.length > 0 && selectedCattles.size === cattles.length;

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedCattles(new Set());
    } else {
      setSelectedCattles(new Set(cattles.map((c) => c.tag_id)));
    }
  };

  /* ──────────────────────────────────────────────────────
     SUBMIT
     ────────────────────────────────────────────────────── */
  const handleSubmit = async () => {
    if (!date || !currentSlot) {
      Alert.alert(t("incomplete_data"));
      return;
    }

    setSubmitting(true);
    try {
      if (currentMode === "FEED") {
        // Build feed payload
        const feed_data = [];
        for (const [tag, feeds] of Object.entries(cattleFeeds)) {
          const values = {};
          for (const [name, qty] of Object.entries(feeds)) {
            const idx = getIndex(name);
            if (idx) values[idx] = qty;
          }
          if (Object.keys(values).length > 0) {
            feed_data.push({ tag_id: tag, values });
          }
        }

        if (feed_data.length === 0) {
          Alert.alert(t("nothing_to_submit"));
          return;
        }

        await cattleFeedApi.submitFeedLogs({
          date: formatDate(date),
          time_of_day: currentSlot,
          feed_data,
        });
        Alert.alert(t("success_label"), t("feed_logs_uploaded"));
      } else {
        // Milk
        const milk_data = {};
        for (const [tag, qty] of Object.entries(cattleMilk)) {
          if (qty && qty > 0) milk_data[tag] = qty;
        }

        if (Object.keys(milk_data).length === 0) {
          Alert.alert(t("note_label"), t("no_data_to_submit"));
          return;
        }

        await cattleMilkApi.submitMilk({
          date: formatDate(date),
          time_of_day: currentSlot,
          milk_data,
        });
        Alert.alert(t("success_label"), t("feed_logs_uploaded"));
      }
    } catch (error) {
      Alert.alert(
        "Error",
        error.message || error.error || t("err_server")
      );
    } finally {
      setSubmitting(false);
      setSelectedCattles(new Set());
    }
  };

  /* ──────────────────────────────────────────────────────
     Bottom-sheet manual form onChangeText handler
     ────────────────────────────────────────────────────── */
  const handleManualInputChange = (fieldKey, text) => {
    const value = Number(text) || 0;

    if (sheetMode === "BATCH_MANUAL") {
      setCattleFeeds((prev) => {
        const next = { ...prev };
        for (const tag of selectedCattles) {
          next[tag] = { ...(next[tag] || {}), [fieldKey]: value };
        }
        return next;
      });
    } else if (sheetMode === "SINGLE_MANUAL" && sheetTargetTag) {
      setCattleFeeds((prev) => ({
        ...prev,
        [sheetTargetTag]: {
          ...(prev[sheetTargetTag] || {}),
          [fieldKey]: value,
        },
      }));
    }
  };

  /* ──────────────────────────────────────────────────────
     Get display value for a bottom-sheet field
     ────────────────────────────────────────────────────── */
  const getFieldValue = (fieldKey) => {
    if (sheetMode === "BATCH_MANUAL") {
      // Show the first selected cattle's value as representative
      const first = Array.from(selectedCattles)[0];
      return cattleFeeds[first]?.[fieldKey]?.toString() || "";
    }
    return cattleFeeds[sheetTargetTag]?.[fieldKey]?.toString() || "";
  };

  /* ──────────────────────────────────────────────────────
     RENDER — Loading
     ────────────────────────────────────────────────────── */
  if (loading) {
    return (
      <View style={styles.centerScreen}>
        <ActivityIndicator size="large" color="green" />
        <AppText style={styles.loadingText}>{t("loading_cattles")}</AppText>
      </View>
    );
  }

  if (submitting) {
    return (
      <View style={styles.centerScreen}>
        <ActivityIndicator size="large" color="green" />
        <AppText style={styles.loadingText}>
          {t("uploading_cattle_feed_logs")}
        </AppText>
      </View>
    );
  }

  /* ──────────────────────────────────────────────────────
     RENDER — Main screen
     ────────────────────────────────────────────────────── */
  const renderHeader = () => (
    <View style={{ paddingBottom: 4 }}>
      {/* ── MODE TOGGLE ────────────────────────────── */}
      <View style={styles.topToggleBar}>
        {["FEED", "MILK"].map((mode) => (
          <TouchableOpacity
            key={mode}
            onPress={() => {
              setCurrentMode(mode);
              setSelectedCattles(new Set());
            }}
            style={[
              styles.toggleBtn,
              currentMode === mode && styles.toggleBtnActive,
            ]}
            activeOpacity={0.8}
          >
            <AppText
              style={[
                styles.toggleBtnText,
                currentMode === mode && styles.toggleBtnTextActive,
              ]}
            >
              {t(mode.toLowerCase() + "_mode")}
            </AppText>
          </TouchableOpacity>
        ))}
      </View>

      {/* ── MY DIET PLANS BUTTON (FEED mode only) ── */}
      {currentMode === "FEED" && (
        <TouchableOpacity
          style={styles.dietPlansButton}
          onPress={() => navigation.navigate("DietPlans")}
          activeOpacity={0.7}
        >
          <AppText style={styles.dietPlansIcon}>📋</AppText>
          <View style={{ flex: 1 }}>
            <AppText style={styles.dietPlansText}>My Diet Plans</AppText>
            <AppText style={styles.dietPlansSubtext}>
              Create, edit & manage your feed templates
            </AppText>
          </View>
          <AppText style={styles.dietPlansArrow}>→</AppText>
        </TouchableOpacity>
      )}

      {/* ── DATE + SLOT ROW ────────────────────────── */}
      {/* DatePicker is a modal overlay, it can be here or outside. */}

      <View style={styles.controlsRow}>
        <TouchableOpacity
          style={styles.dateButton}
          onPress={() => setShowDatePicker(true)}
          activeOpacity={0.7}
        >
          <AppText style={styles.dateIcon}>📅</AppText>
          <AppText style={styles.dateText}>{date.toDateString()}</AppText>
        </TouchableOpacity>

        <View style={styles.slotPicker}>
          <Picker
            selectedValue={currentSlot}
            onValueChange={setCurrentSlot}
            style={styles.pickerInner}
            dropdownIconColor="#6C727A"
          >
            <Picker.Item label={t("morning_uppercase")} value="MORNING" />
            <Picker.Item label={t("evening_uppercase")} value="EVENING" />
          </Picker>
        </View>
      </View>

      {/* ── SELECT ALL + BATCH BAR ─────────────────── */}
      <View style={styles.selectAllRow}>
        <TouchableOpacity
          style={styles.selectAllButton}
          onPress={toggleSelectAll}
          activeOpacity={0.7}
        >
          <Checkbox
            status={allSelected ? "checked" : "unchecked"}
            color="green"
            onPress={toggleSelectAll}
          />
          <AppText style={styles.selectAllText}>
            {allSelected ? "Deselect All" : "Select All"}
          </AppText>
        </TouchableOpacity>

        {selectedCattles.size > 0 && (
          <View style={styles.selectedBadge}>
            <AppText style={styles.selectedBadgeText}>
              {selectedCattles.size}
            </AppText>
          </View>
        )}
      </View>

      {/* ── BATCH ACTION BAR ───────────────────────── */}
      {selectedCattles.size > 0 && (
        <View style={styles.batchBar}>
          <AppText style={styles.batchBarTitle}>
            {selectedCattles.size} cattle selected
          </AppText>

          {currentMode === "FEED" ? (
            <View style={styles.batchBtnRow}>
              <TouchableOpacity
                style={styles.batchBtn}
                onPress={handleBatchDiet}
                activeOpacity={0.7}
              >
                <AppText style={styles.batchBtnText}>🍽  Apply Diet Plan</AppText>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.batchBtn, styles.batchBtnSecondary]}
                onPress={handleBatchManual}
                activeOpacity={0.7}
              >
                <AppText style={styles.batchBtnTextSecondary}>
                  ✏️  Manual Fill
                </AppText>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.batchMilkRow}>
              <TextInput
                value={batchMilkValue}
                onChangeText={setBatchMilkValue}
                keyboardType="numeric"
                placeholder="Enter ml for all selected"
                placeholderTextColor="#9CA3AF"
                style={styles.batchMilkInput}
              />
              <TouchableOpacity
                style={styles.batchMilkApply}
                onPress={handleBatchMilkApply}
                activeOpacity={0.7}
              >
                <AppText style={styles.batchMilkApplyText}>Apply</AppText>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      {showDatePicker && (
        <DateTimePicker
          value={date}
          onChange={onDateChange}
          mode="date"
          maximumDate={new Date()}
        />
      )}

      {/* ── CATTLE LIST ────────────────────────────── */}
      <FlatList
        ListHeaderComponent={renderHeader}
        data={cattles}
        contentContainerStyle={{ paddingBottom: 30 }}
        showsVerticalScrollIndicator={false}
        keyExtractor={(item) => String(item.tag_id)}
        renderItem={({ item }) => (
          <CattleCard
            tag_id={item.tag_id}
            in_milk={item.in_milk}
            breed={item.breed}
            type={item.type}
            name={item.name}
            photo={item.photo}
            currentMode={currentMode}
            // Selection
            isSelected={selectedCattles.has(item.tag_id)}
            onToggleSelect={() => {
              setSelectedCattles((prev) => {
                const s = new Set(prev);
                s.has(item.tag_id) ? s.delete(item.tag_id) : s.add(item.tag_id);
                return s;
              });
            }}
            // Feed
            feedData={cattleFeeds[item.tag_id]}
            feedSetter={applySingleDiet}
            dietHandler={handleSingleDiet}
            manualHandler={() => handleSingleManual(item.tag_id)}
            fetchDietPlans={fetchDietPlans}
            dietPlans={dietPlans}
            // Milk
            milkValue={cattleMilk[item.tag_id]}
            onMilkChange={(val) => {
              setCattleMilk((prev) => ({
                ...prev,
                [item.tag_id]: Number(val) || 0,
              }));
            }}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <AppText style={styles.emptyStateText}>
              No cattle found. Add cattle first!
            </AppText>
          </View>
        }
      />

      {/* ── BOTTOM SHEET ───────────────────────────── */}
      <BottomSheet
        ref={bottomSheetRef}
        snapPoints={snapPoints}
        index={-1}
        enablePanDownToClose
        onClose={() => {
          setSheetMode(null);
          setSheetTargetTag(null);
        }}
        backgroundStyle={styles.sheetBackground}
        handleIndicatorStyle={styles.sheetHandle}
      >
        <BottomSheetScrollView
          style={{ flex: 1, padding: 20 }}
          contentContainerStyle={{ paddingBottom: 60 }}
          keyboardShouldPersistTaps="handled"
        >
          {/* ── BATCH DIET – pick a plan ── */}
          {sheetMode === "BATCH_DIET" && (
            <View>
              <AppText style={styles.sheetTitle}>
                Apply Diet Plan to {selectedCattles.size} Cattle
              </AppText>
              <AppText style={styles.sheetSubtitle}>
                Tap a plan to apply it to all selected cattle.
              </AppText>

              {dietPlans && dietPlans.length > 0 ? (
                dietPlans.map((plan, idx) => (
                  <TouchableOpacity
                    key={plan.diet_plan_id || idx}
                    style={styles.dietPlanCard}
                    onPress={() => applyBatchDiet(plan)}
                    activeOpacity={0.7}
                  >
                    <AppText style={styles.dietPlanName}>{plan.name}</AppText>
                    <AppText style={styles.dietPlanArrow}>→</AppText>
                  </TouchableOpacity>
                ))
              ) : (
                <AppText style={styles.emptyStateText}>
                  {t("no_diet_plans")}
                </AppText>
              )}
            </View>
          )}

          {/* ── MANUAL FILL (single or batch) ── */}
          {(sheetMode === "SINGLE_MANUAL" ||
            sheetMode === "BATCH_MANUAL") && (
            <View>
              <AppText style={styles.sheetTitle}>
                {sheetMode === "BATCH_MANUAL"
                  ? `Manual Fill — ${selectedCattles.size} Cattle`
                  : `Manual Fill — Tag: ${sheetTargetTag}`}
              </AppText>

              {FEED_FORM_SCHEMA(t).map((group) => (
                <View key={group.nutrient} style={styles.formGroup}>
                  <View style={styles.formGroupHeader}>
                    <AppText style={styles.formGroupTitle}>
                      {group.nutrient}
                    </AppText>
                  </View>

                  {group.fields.map((field) => (
                    <View key={field.key} style={styles.formRow}>
                      <AppText style={styles.formLabel}>{field.label}</AppText>
                      <TextInput
                        keyboardType="numeric"
                        placeholder="0"
                        placeholderTextColor="#9CA3AF"
                        value={getFieldValue(field.key)}
                        onChangeText={(text) =>
                          handleManualInputChange(field.key, text)
                        }
                        style={styles.formInput}
                      />
                    </View>
                  ))}
                </View>
              ))}
            </View>
          )}
        </BottomSheetScrollView>
      </BottomSheet>
    </View>
  );
}

/* ================================================================
   STYLES
   ================================================================ */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FA",
    paddingHorizontal: 16,
    paddingTop: 12,
  },

  centerScreen: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F5F7FA",
    gap: 12,
  },

  loadingText: {
    fontSize: 14,
    color: "#6C727A",
    fontWeight: "500",
  },

  /* ── Toggle Bar ──────────────────────────── */
  topToggleBar: {
    flexDirection: "row",
    backgroundColor: "#E5E7EB",
    borderRadius: 14,
    padding: 4,
    marginBottom: 16,
  },

  /* ── Diet Plans Button ───────────────────── */
  dietPlansButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
    gap: 12,
  },

  dietPlansIcon: {
    fontSize: 22,
  },

  dietPlansText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1A1C1E",
    marginBottom: 2,
  },

  dietPlansSubtext: {
    fontSize: 12,
    color: "#6C727A",
    fontWeight: "500",
  },

  dietPlansArrow: {
    fontSize: 20,
    color: "#9CA3AF",
    fontWeight: "700",
  },

  toggleBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 11,
  },

  toggleBtnActive: {
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },

  toggleBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#9CA3AF",
  },

  toggleBtnTextActive: {
    color: "#1A1C1E",
  },

  /* ── Date & Slot controls ────────────────── */
  controlsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 14,
  },

  dateButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    elevation: 1,
    gap: 8,
  },

  dateIcon: {
    fontSize: 16,
  },

  dateText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#1A1C1E",
  },

  slotPicker: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    overflow: "hidden",
    elevation: 1,
  },

  pickerInner: {
    color: "#1A1C1E",
    backgroundColor: "transparent",
  },

  /* ── Select All ──────────────────────────── */
  selectAllRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },

  selectAllButton: {
    flexDirection: "row",
    alignItems: "center",
  },

  selectAllText: {
    fontWeight: "600",
    color: "#374151",
    fontSize: 14,
  },

  selectedBadge: {
    backgroundColor: "green",
    minWidth: 26,
    height: 26,
    borderRadius: 13,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 8,
  },

  selectedBadgeText: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 12,
  },

  /* ── Batch Action Bar ────────────────────── */
  batchBar: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1.5,
    borderColor: "green",
    elevation: 2,
  },

  batchBarTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "green",
    marginBottom: 10,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },

  batchBtnRow: {
    flexDirection: "row",
    gap: 10,
  },

  batchBtn: {
    flex: 1,
    backgroundColor: "green",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },

  batchBtnText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 13,
  },

  batchBtnSecondary: {
    backgroundColor: "#F3F4F6",
  },

  batchBtnTextSecondary: {
    color: "#374151",
    fontWeight: "700",
    fontSize: 13,
  },

  batchMilkRow: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
  },

  batchMilkInput: {
    flex: 1,
    backgroundColor: "#F9FAFB",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    fontWeight: "600",
    color: "#1A1C1E",
  },

  batchMilkApply: {
    backgroundColor: "green",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
  },

  batchMilkApplyText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 14,
  },

  /* ── Empty state ─────────────────────────── */
  emptyState: {
    alignItems: "center",
    paddingVertical: 60,
  },

  emptyStateText: {
    color: "#9CA3AF",
    fontSize: 14,
    fontWeight: "500",
  },

  /* ── Bottom Sheet ────────────────────────── */
  sheetBackground: {
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: -5 },
    elevation: 10,
  },

  sheetHandle: {
    backgroundColor: "#D1D5DB",
    width: 40,
  },

  sheetTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1A1C1E",
    marginBottom: 4,
  },

  sheetSubtitle: {
    fontSize: 13,
    color: "#6C727A",
    marginBottom: 20,
  },

  dietPlanCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#F9FAFB",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    marginBottom: 10,
  },

  dietPlanName: {
    fontWeight: "700",
    fontSize: 15,
    color: "#1A1C1E",
  },

  dietPlanArrow: {
    fontSize: 18,
    color: "green",
    fontWeight: "700",
  },

  /* ── Form (manual fill sheet) ────────────── */
  formGroup: {
    marginBottom: 24,
  },

  formGroupHeader: {
    backgroundColor: "#F0FDF4",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 12,
  },

  formGroupTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "green",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },

  formRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    paddingHorizontal: 4,
  },

  formLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: "500",
    color: "#374151",
  },

  formInput: {
    width: 100,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 8,
    textAlign: "right",
    backgroundColor: "#F9FAFB",
    fontSize: 14,
    fontWeight: "600",
    color: "#1A1C1E",
  },
});