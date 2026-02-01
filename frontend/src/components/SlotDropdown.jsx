import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { colors } from "../theme/colors";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

export default function SlotDropdown({ value, onChange, open, setOpen }) {

  const options = ["MORNING", "EVENING"];

  return (
    <View style={styles.wrapper}>
      <TouchableOpacity
        style={styles.button}
        onPress={() => setOpen(!open)}
        activeOpacity={0.8}
      >
        <Text style={styles.buttonText}>{value}</Text>
        <Icon name={open ? "chevron-up" : "chevron-down"} size={20} color={colors.text.secondary} />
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
              <Text
                style={[
                  styles.optionText,
                  opt === value && { fontWeight: "700", color: colors.primary },
                ]}
              >
                {opt}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}


const styles = StyleSheet.create({
  wrapper: {
    width: 140,
    position: "relative"
  },

  button: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },

  buttonText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text.primary,
  },

  dropdown: {
    position: "absolute",
    top: 48,                 // height of button + gap
    left: 0,
    right: 0,

    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,

    zIndex: 2000,            // iOS
    elevation: 8,           // Android

    shadowColor: colors.shadow,
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },

    overflow: "hidden",
  },


  option: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.border,
  },

  optionText: {
    fontSize: 14,
    color: colors.text.primary,
  },
});
