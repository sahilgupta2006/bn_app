import React, { useState } from "react";
import { View, Image, StyleSheet } from "react-native";
import AppText from "./AppText";

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .map(w => w[0]?.toUpperCase())
    .slice(0, 2)
    .join("");

export default function Avatar({
  uri,
  name,
  size = 100,
  border = true,
}) {
  const [imageError, setImageError] = useState(false);

  const initials = getInitials(name);

  return (
    <View
      style={[
        styles.wrapper,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: border ? 2 : 0,
        },
      ]}
    >
      {uri && !imageError ? (
        <Image
          source={{ uri }}
          style={styles.image}
          onError={() => setImageError(true)}
        />
      ) : (
        <AppText style={[styles.initials, { fontSize: size * 0.32 }]}>
          {initials}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: "#E2E8F0",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    borderColor: "black",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  initials: {
    fontWeight: "800",
    color: "#1A1C1E",
  },
});