import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  useColorScheme,
} from "react-native";
import { LineChart } from "react-native-chart-kit";

const screenWidth = Dimensions.get("window").width;
const chartWidth = screenWidth - 64;

export default function FeedingMilkChart() {
  const isDarkMode = useColorScheme() === "dark";
  const [slot, setSlot] = useState("MORNING");

  // Dummy data (replace later with API)
  const labels = ["M", "T", "W", "T", "F", "S", "S"];

  const DATA = {
    MORNING: {
      feeding: [12, 10, 11, 13, 9, 8, 10],
      milk: [18, 17, 19, 18, 16, 15, 17],
    },
    EVENING: {
      feeding: [8, 9, 7, 8, 9, 6, 7],
      milk: [14, 13, 15, 14, 12, 11, 13],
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
      {/* Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.title, isDarkMode && styles.textDark]}>
            Feeding & Milk Trend
          </Text>
          <Text style={styles.subtitle}>
            {slot === "MORNING" ? "Morning" : "Evening"}
          </Text>
        </View>

        {/* Slot toggle */}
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

      {/* Line Chart */}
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
  <Text
    onPress={onPress}
    style={[styles.toggle, active && styles.toggleActive]}
  >
    {label}
  </Text>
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
});
