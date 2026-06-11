import {
  StyleSheet,
  View,
  TouchableOpacity,
  FlatList,
  TextInput,
  Alert,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";

import { useState, useCallback } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { dietPlanApi } from "../../../api/dietPlan";
import { useTranslation } from "react-i18next";
import AppText from "../../../components/AppText";
import getIndex from "../../../utils/feedConsttMapping";

/* ────────────────────────────────────────────────────────────
   Feed nutrient schema — same keys as FEED_FORM_SCHEMA
   ──────────────────────────────────────────────────────────── */
const NUTRIENT_GROUPS = (t) => [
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
   Build empty nutrient map for a new plan
   ──────────────────────────────────────────────────────────── */
const buildEmptyNutrients = () => {
  const nutrients = {};
  const groups = NUTRIENT_GROUPS((k) => k); // use raw keys
  for (const group of groups) {
    const cat = {};
    for (const f of group.fields) {
      cat[f.key] = 0;
    }
    nutrients[group.nutrient] = cat;
  }
  return nutrients;
};

/* ────────────────────────────────────────────────────────────
   Flatten nested nutrients → flat { Grass: 100, Hay: 200 }
   ──────────────────────────────────────────────────────────── */
const flattenNutrients = (nutrients) => {
  const flat = {};
  if (!nutrients) return flat;
  for (const categories of Object.values(nutrients)) {
    for (const [key, val] of Object.entries(categories)) {
      flat[key] = val;
    }
  }
  return flat;
};

/* ================================================================
   COMPONENT
   ================================================================ */
export default function DietPlansScreen({ navigation }) {
  const { t } = useTranslation();

  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // ── Form state ──
  const [showForm, setShowForm] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null); // null = creating new
  const [formName, setFormName] = useState("");
  const [formValues, setFormValues] = useState({}); // flat { Grass: 100, … }

  /* ──────────────────────────────────────────────────────
     FETCH
     ────────────────────────────────────────────────────── */
  const fetchPlans = useCallback(async () => {
    setLoading(true);
    try {
      const data = await dietPlanApi.getAll();
      setPlans(data || []);
    } catch (error) {
      Alert.alert("Error", error.message || "Could not fetch diet plans");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchPlans();
    }, [fetchPlans])
  );

  /* ──────────────────────────────────────────────────────
     OPEN CREATE FORM
     ────────────────────────────────────────────────────── */
  const openCreate = () => {
    setEditingPlan(null);
    setFormName("");
    setFormValues({});
    setShowForm(true);
  };

  /* ──────────────────────────────────────────────────────
     OPEN EDIT FORM
     ────────────────────────────────────────────────────── */
  const openEdit = (plan) => {
    setEditingPlan(plan);
    setFormName(plan.name || "");
    setFormValues(flattenNutrients(plan.nutrients));
    setShowForm(true);
  };

  /* ──────────────────────────────────────────────────────
     SAVE (create or update)
     ────────────────────────────────────────────────────── */
  const handleSave = async () => {
    if (!formName.trim()) {
      Alert.alert("Error", "Please enter a diet plan name");
      return;
    }

    const values = {};
    let hasValues = false;

    for (const [key, qty] of Object.entries(formValues)) {
      if (qty > 0) {
        const id = getIndex(key);
        if (id) {
          values[id] = qty;
          hasValues = true;
        }
      }
    }

    if (!hasValues) {
      Alert.alert("Error", "Diet plan must have at least one constituent value greater than 0.");
      return;
    }

    setSaving(true);
    try {
      if (editingPlan) {
        const payload = { name: formName.trim(), values };
        await dietPlanApi.update(editingPlan.diet_plan_id, payload);
        Alert.alert("Success", "Diet plan updated!");
      } else {
        const payload = { diet_plans: [{ name: formName.trim(), values }] };
        await dietPlanApi.create(payload);
        Alert.alert("Success", "Diet plan created!");
      }

      setShowForm(false);
      setEditingPlan(null);
      setFormName("");
      setFormValues({});
      fetchPlans();
    } catch (error) {
      Alert.alert("Error", error.message || "Could not save diet plan");
    } finally {
      setSaving(false);
    }
  };

  /* ──────────────────────────────────────────────────────
     DELETE
     ────────────────────────────────────────────────────── */
  const handleDelete = (plan) => {
    Alert.alert(
      "Delete Diet Plan",
      `Are you sure you want to delete "${plan.name}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await dietPlanApi.delete(plan.diet_plan_id);
              fetchPlans();
            } catch (error) {
              Alert.alert("Error", error.message || "Could not delete");
            }
          },
        },
      ]
    );
  };

  /* ──────────────────────────────────────────────────────
     Update a single field value
     ────────────────────────────────────────────────────── */
  const updateField = (key, text) => {
    setFormValues((prev) => ({
      ...prev,
      [key]: Number(text) || 0,
    }));
  };

  /* ──────────────────────────────────────────────────────
     RENDER — Loading
     ────────────────────────────────────────────────────── */
  if (loading && plans.length === 0) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="green" />
        <AppText style={styles.loadingText}>Loading diet plans…</AppText>
      </View>
    );
  }

  /* ──────────────────────────────────────────────────────
     RENDER — Form (create / edit)
     ────────────────────────────────────────────────────── */
  if (showForm) {
    return (
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={{ paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.formHeader}>
            <AppText style={styles.formHeaderTitle}>
              {editingPlan ? "Edit Diet Plan" : "New Diet Plan"}
            </AppText>
            <TouchableOpacity onPress={() => setShowForm(false)}>
              <AppText style={styles.cancelText}>Cancel</AppText>
            </TouchableOpacity>
          </View>

          {/* Name input */}
          <View style={styles.nameInputContainer}>
            <AppText style={styles.nameLabel}>Plan Name</AppText>
            <TextInput
              value={formName}
              onChangeText={setFormName}
              placeholder="e.g. High Protein Mix"
              placeholderTextColor="#9CA3AF"
              style={styles.nameInput}
            />
          </View>

          {/* Nutrient groups */}
          {NUTRIENT_GROUPS(t).map((group) => (
            <View key={group.nutrient} style={styles.nutrientGroup}>
              <View style={styles.nutrientGroupHeader}>
                <AppText style={styles.nutrientGroupTitle}>
                  {group.nutrient}
                </AppText>
              </View>

              {group.fields.map((field) => (
                <View key={field.key} style={styles.fieldRow}>
                  <AppText style={styles.fieldLabel}>{field.label}</AppText>
                  <TextInput
                    keyboardType="numeric"
                    placeholder="0"
                    placeholderTextColor="#9CA3AF"
                    value={
                      formValues[field.key]
                        ? String(formValues[field.key])
                        : ""
                    }
                    onChangeText={(text) => updateField(field.key, text)}
                    style={styles.fieldInput}
                  />
                </View>
              ))}
            </View>
          ))}

          {/* Save button */}
          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSave}
            activeOpacity={0.7}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <AppText style={styles.saveButtonText}>
                {editingPlan ? "Update Diet Plan" : "Create Diet Plan"}
              </AppText>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  /* ──────────────────────────────────────────────────────
     RENDER — Plan list
     ────────────────────────────────────────────────────── */
  return (
    <View style={styles.container}>
      {/* Create button */}
      <TouchableOpacity
        style={styles.createButton}
        onPress={openCreate}
        activeOpacity={0.7}
      >
        <AppText style={styles.createButtonIcon}>+</AppText>
        <AppText style={styles.createButtonText}>Create New Diet Plan</AppText>
      </TouchableOpacity>

      {/* Plan list */}
      <FlatList
        data={plans}
        keyExtractor={(item) => String(item.diet_plan_id)}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 20 }}
        renderItem={({ item }) => {
          const flat = flattenNutrients(item.nutrients);
          const totalG = Object.values(flat).reduce((a, b) => a + b, 0);
          const fieldCount = Object.values(flat).filter((v) => v > 0).length;

          return (
            <View style={styles.planCard}>
              {/* Top row */}
              <View style={styles.planCardTop}>
                <View style={{ flex: 1 }}>
                  <AppText style={styles.planName}>{item.name}</AppText>
                  <AppText style={styles.planMeta}>
                    {fieldCount} nutrients · {totalG}g total
                  </AppText>
                </View>

                <View style={styles.planActions}>
                  <TouchableOpacity
                    style={styles.editBtn}
                    onPress={() => openEdit(item)}
                    activeOpacity={0.7}
                  >
                    <AppText style={styles.editBtnText}>Edit</AppText>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={() => handleDelete(item)}
                    activeOpacity={0.7}
                  >
                    <AppText style={styles.deleteBtnText}>Delete</AppText>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Nutrient preview chips */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}
              >
                {Object.entries(flat)
                  .filter(([, v]) => v > 0)
                  .map(([key, val]) => (
                    <View key={key} style={styles.chip}>
                      <AppText style={styles.chipText}>
                        {key}: {val}g
                      </AppText>
                    </View>
                  ))}
              </ScrollView>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <AppText style={styles.emptyIcon}>📋</AppText>
            <AppText style={styles.emptyTitle}>No Diet Plans Yet</AppText>
            <AppText style={styles.emptyDesc}>
              Create your first diet plan to quickly apply feed values to your
              cattle.
            </AppText>
          </View>
        }
      />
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

  center: {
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

  /* ── Create Button ───────────────────────── */
  createButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "green",
    paddingVertical: 14,
    borderRadius: 14,
    marginBottom: 16,
    gap: 8,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },

  createButtonIcon: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "800",
  },

  createButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },

  /* ── Plan Card ───────────────────────────── */
  planCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    elevation: 1,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },

  planCardTop: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },

  planName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1A1C1E",
    marginBottom: 2,
  },

  planMeta: {
    fontSize: 12,
    color: "#9CA3AF",
    fontWeight: "500",
  },

  planActions: {
    flexDirection: "row",
    gap: 8,
  },

  editBtn: {
    backgroundColor: "#DBEAFE",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },

  editBtnText: {
    color: "#1D4ED8",
    fontWeight: "700",
    fontSize: 13,
  },

  deleteBtn: {
    backgroundColor: "#FEE2E2",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },

  deleteBtnText: {
    color: "#DC2626",
    fontWeight: "700",
    fontSize: 13,
  },

  chipRow: {
    gap: 6,
    paddingVertical: 2,
  },

  chip: {
    backgroundColor: "#F0FDF4",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#D1FAE5",
  },

  chipText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#059669",
  },

  /* ── Empty State ─────────────────────────── */
  emptyState: {
    alignItems: "center",
    paddingVertical: 60,
    paddingHorizontal: 40,
  },

  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },

  emptyTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1A1C1E",
    marginBottom: 8,
  },

  emptyDesc: {
    fontSize: 14,
    color: "#6C727A",
    textAlign: "center",
    lineHeight: 20,
  },

  /* ── Form ─────────────────────────────────── */
  formHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },

  formHeaderTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#1A1C1E",
  },

  cancelText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#DC2626",
  },

  nameInputContainer: {
    marginBottom: 24,
  },

  nameLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#374151",
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },

  nameInput: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    fontWeight: "600",
    color: "#1A1C1E",
  },

  nutrientGroup: {
    marginBottom: 20,
  },

  nutrientGroupHeader: {
    backgroundColor: "#F0FDF4",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 12,
  },

  nutrientGroupTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "green",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },

  fieldRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    paddingHorizontal: 4,
  },

  fieldLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: "500",
    color: "#374151",
  },

  fieldInput: {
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

  saveButton: {
    backgroundColor: "green",
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 10,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },

  saveButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
});
