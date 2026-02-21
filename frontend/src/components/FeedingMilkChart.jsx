import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  useColorScheme,
  TouchableOpacity,
  Alert
} from "react-native";
import { LineChart } from "react-native-chart-kit";

const screenWidth = Dimensions.get("window").width;
const chartWidth = screenWidth - 64;

import AppText from "./AppText";

export default function FeedingMilkChart({setShowDatePicker, date, slot, setSlot, feed_data, milk_data}) {
  const isDarkMode = useColorScheme() === "dark";
  // const [slot, setSlot] = useState("MORNING");
  // const [date, setDate] = useState(new Date());
  // Dummy data (replace later with API)
  let labels = Object.keys(feed_data);

  const feedobj = Object.values(feed_data);
  const milkobj = Object.values(milk_data);

  const feedmorn = labels.map(d => feed_data[d]["MORNING"]);
  const feedeve = labels.map(d => feed_data[d]["EVENING"]);

  const milkmorn = labels.map(d => milk_data[d]["MORNING"]);
  const milkeve = labels.map(d => milk_data[d]["EVENING"]);

  labels = Object.keys(feed_data).map((d) => (d.split("-")[2]));

  // Alert.alert("test", feedmorn.toString());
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
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={{flexDirection: "row", 
          alignItems: "center"}}>
          <AppText style={[styles.title, isDarkMode && styles.textDark]}>
            Feeding & Milk Trend (Last 7 Days)
          </AppText>
          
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
      <View style={{flexDirection: "row", alignItems: "center", justifyContent: "space-between"}}>
        <TouchableOpacity style={styles.datePickerStyle} onPress={() => setShowDatePicker(true)}>
              <AppText>{date.toISOString().split("T")[0]}</AppText>
          </TouchableOpacity>

          <AppText style={styles.subtitle}>
            {slot === "MORNING" ? "Morning" : "Evening"}
          </AppText>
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
    // lineHeight: 20
    // marginLeft: 5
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
  datePickerStyle: {
    // shadowColor: "black",
    backgroundColor: "#FFFFFF",
    shadowRadius: 4,
    shadowOpacity: 0.05,
    elevation: 2,
    paddingHorizontal: 5,
    paddingVertical: 7,
    borderRadius: 12
    }
});
