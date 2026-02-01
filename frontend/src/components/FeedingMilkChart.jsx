import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Alert
} from "react-native";
import { LineChart } from "react-native-chart-kit";
import { colors } from "../theme/colors";
import { theme } from "../theme/theme";

const screenWidth = Dimensions.get("window").width;
const chartWidth = screenWidth - 48;

export default function FeedingMilkChart({setShowDatePicker, date, slot, setSlot, feed_data, milk_data}) {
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
    backgroundGradientFrom: colors.surface,
    backgroundGradientTo: colors.surface,
    decimalPlaces: 1,
    color: (opacity = 1) => `rgba(46, 125, 50, ${opacity})`, // colors.primary
    labelColor: (opacity = 1) => `rgba(117, 117, 117, ${opacity})`, // colors.gray
    propsForDots: {
      r: "4",
      strokeWidth: "2",
      stroke: colors.primary,
    },
    fillShadowGradient: colors.primary,
    fillShadowGradientOpacity: 0.1,
  };

  return (
    <View style={styles.card}>
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={{flexDirection: "row", 
          alignItems: "center"}}>
          <Text style={styles.title}>
            Feeding & Milk Trend (Last 7 Days)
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
      <View style={{flexDirection: "row", alignItems: "center", justifyContent: "space-between"}}>
        <TouchableOpacity style={styles.datePickerStyle} onPress={() => setShowDatePicker(true)}>
              <Text style={{color: colors.textPrimary}}>{date.toISOString().split("T")[0]}</Text>
          </TouchableOpacity>

          <Text style={styles.subtitle}>
            {slot === "MORNING" ? "Morning" : "Evening"}
          </Text>
      </View>

      {/* Line Chart */}
      <LineChart
        data={{
          labels,
          datasets: [
            {
              data: DATA[slot].feeding,
              color: () => colors.primary,
              strokeWidth: 2,
            },
            {
              data: DATA[slot].milk,
              color: () => colors.secondary,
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
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: colors.shadow,
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.textPrimary,
    // marginLeft: 5
  },
  subtitle: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  toggleRow: {
    flexDirection: "row",
    backgroundColor: colors.surfaceVariant,
    borderRadius: 999,
    padding: 2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  toggle: {
    fontSize: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    color: colors.textSecondary,
  },
  toggleActive: {
    backgroundColor: colors.primary,
    color: colors.white,
    borderRadius: 999,
  },
  chart: {
    marginTop: 8,
    borderRadius: 12,
  },
  datePickerStyle: {
    shadowColor: colors.shadow,
    backgroundColor: colors.surface,
    shadowRadius: 4,
    shadowOpacity: 0.05,
    elevation: 2,
    paddingHorizontal: 5,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border
    }
});
