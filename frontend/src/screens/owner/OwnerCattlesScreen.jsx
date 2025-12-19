import React from "react";
import { View, Text, StyleSheet } from "react-native";

export default function OwnerCattlesScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>My Cattles</Text>
      <Text>List / add / disown cattle here</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 20,
    fontWeight: "600",
  },
});
