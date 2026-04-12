import React, { useState } from "react";
import {
  View,
  StyleSheet,
  Dimensions,
  useColorScheme,
  TouchableOpacity,
} from "react-native";
import { LineChart } from "react-native-chart-kit";
import AppText from "./AppText";

const screenWidth = Dimensions.get("window").width;
const chartWidth = screenWidth - 64;

export default function FeedingMilkChart({
  x = 30,
  setShowDatePicker,
  date,
  slot,
  setSlot,
  feed_data,
  milk_data,
}) {
  const isDarkMode = useColorScheme() === "dark";

  const WINDOW_SIZE = 7;
  const [startIndex, setStartIndex] = useState(0);

  // ---- Full labels (dates) ----
  const allLabels = Object.keys(feed_data);

  // ---- Clamp startIndex if data smaller ----
  const maxStart = Math.max(0, allLabels.length - WINDOW_SIZE);

  // ---- Visible window ----
  const visibleLabels = allLabels.slice(
    startIndex,
    startIndex + WINDOW_SIZE
  );

  // ---- Extract data ----
  const feedmorn = visibleLabels.map((d) => feed_data[d]?.MORNING || 0);
  const feedeve = visibleLabels.map((d) => feed_data[d]?.EVENING || 0);

  const milkmorn = visibleLabels.map((d) => milk_data[d]?.MORNING || 0);
  const milkeve = visibleLabels.map((d) => milk_data[d]?.EVENING || 0);

  // ---- Clean labels (day only) ----
  const labels = visibleLabels.map((d) => d.split("-")[2]);

  const DATA = {
    MORNING: {
      feeding: feedmorn,
      milk: milkmorn,
    },
    EVENING: {
      feeding: feedeve,
      milk: milkeve,
    },
  };

  const chartConfig = {
    backgroundGradientFrom: isDarkMode ? "#111827" : "#f4f7ff",
    backgroundGradientTo: isDarkMode ? "#020617" : "#e5edff",
    decimalPlaces: 1,
    color: (opacity = 1) =>
      isDarkMode
        ? `rgba(249,250,251,${opacity})`
        : `rgba(15,23,42,${opacity})`,
    labelColor: (opacity = 1) =>
      isDarkMode
        ? `rgba(229,231,235,${opacity})`
        : `rgba(55,65,81,${opacity})`,
    propsForDots: {
      r: "4",
      strokeWidth: "2",
      stroke: "#ffffff",
    },
  };

  return (
    <View style={[styles.card, isDarkMode && styles.cardDark]}>
      {/* HEADER */}
      <View style={styles.headerRow}>
        <AppText style={[styles.title, isDarkMode && styles.textDark]}>
          Feeding & Milk Trend (Last {x} Days)
        </AppText>

        <View style={styles.toggleRow}>
          <Toggle
            label="M"
            active={slot === "MORNING"}
            onPress={() => setSlot("MORNING")}
          />
          <Toggle
            label="E"
            active={slot === "EVENING"}
            onPress={() => setSlot("EVENING")}
          />
        </View>
      </View>

      {/* DATE + SLOT */}
      <View style={styles.dateRow}>
        <TouchableOpacity
          style={styles.datePickerStyle}
          onPress={() => setShowDatePicker(true)}
        >
          <AppText>{date.toISOString().split("T")[0]}</AppText>
        </TouchableOpacity>

        <AppText style={styles.subtitle}>
          {slot === "MORNING" ? "Morning" : "Evening"}
        </AppText>
      </View>

      {/* SLIDER CONTROLS */}
      <View style={styles.sliderControls}>
        <TouchableOpacity
          onPress={() =>
            setStartIndex((prev) => Math.max(prev - 1, 0))
          }
        >
          <AppText style={styles.arrow}>←</AppText>
        </TouchableOpacity>

        <AppText style={{color: "white"}}>
          Days {startIndex + 1} -{" "}
          {Math.min(startIndex + WINDOW_SIZE, allLabels.length)}
        </AppText>

        <TouchableOpacity
          onPress={() =>
            setStartIndex((prev) =>
              Math.min(prev + 1, maxStart)
            )
          }
        >
          <AppText style={styles.arrow}>→</AppText>
        </TouchableOpacity>
      </View>

      {/* CHART */}
      <LineChart
        data={{
          labels,
          datasets: [
            {
              data: DATA[slot].feeding,
              color: () => "#4a7dff",
              strokeWidth: 2,
            },
            {
              data: DATA[slot].milk,
              color: () => "#10b981",
              strokeWidth: 2,
            },
          ],
          legend: ["Feeding (kg)", "Milk (L)"],
        }}
        width={chartWidth}
        height={220}
        chartConfig={chartConfig}
        bezier
        withShadow={false}
        style={styles.chart}
      />
    </View>
  );
}

const Toggle = ({ label, active, onPress }) => (
  <AppText
    onPress={onPress}
    style={[styles.toggle, active && styles.toggleActive]}
  >
    {label}
  </AppText>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
  },
  cardDark: {
    backgroundColor: "#111827",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
  },
  textDark: {
    color: "#ffffff",
  },
  subtitle: {
    fontSize: 12,
    color: "#6b7280",
  },
  toggleRow: {
    flexDirection: "row",
    backgroundColor: "#e5e7eb",
    borderRadius: 999,
    padding: 2,
  },
  toggle: {
    fontSize: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    color: "#374151",
  },
  toggleActive: {
    backgroundColor: "#2563eb",
    color: "#ffffff",
    borderRadius: 999,
  },
  chart: {
    marginTop: 8,
    borderRadius: 12,
  },
  dateRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  datePickerStyle: {
    backgroundColor: "#FFFFFF",
    elevation: 2,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 10,
  },
  sliderControls: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    // color: "white",
    marginVertical: 10,
  },
  arrow: {
    fontSize: 18,
    fontWeight: "bold",
    color: "white"  
  },
});