import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";

import AppText from "./AppText";


export default function SlotDropdown({ value, onChange, open, setOpen }) {

  const options = ["MORNING", "EVENING"];

  return (
    <View style={styles.wrapper}>
      <TouchableOpacity
        style={styles.button}
        onPress={() => setOpen(!open)}
        activeOpacity={0.8}
      >
        <AppText style={styles.buttonText}>{value}</AppText>
        <AppText style={styles.chevron}>▾</AppText>
      </TouchableOpacity>

      {open && (
        <View style={styles.dropdown}>
          {options.map((opt) => (
            <TouchableOpacity
              key={opt}
              style={styles.option}
              onPress={() => {
                onChange(opt);
                setOpen(false);
              }}
            >
              <AppText
                style={[
                  styles.optionText,
                  opt === value && { fontWeight: "700" },
                ]}
              >
                {opt}
              </AppText>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}


const styles = StyleSheet.create({
  wrapper: {
    width: 130,
    position: "relative"
  },

  button: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "#F1F5F9",
  },

  buttonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1A1C1E",
  },

  chevron: {
    fontSize: 14,
    color: "#6B7280",
  },

  dropdown: {
    position: "absolute",
    top: 42,                 // height of button + gap
    left: 0,
    right: 0,

    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",

    zIndex: 2000,            // iOS
    elevation: 20,           // Android

    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },

    overflow: "hidden",
  },


  option: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: "#FFFFFF"
  },

  optionText: {
    fontSize: 14,
    color: "#1A1C1E",
  },
});
