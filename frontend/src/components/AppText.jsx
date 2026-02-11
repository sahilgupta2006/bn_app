import React from 'react';
import { Text, StyleSheet } from 'react-native';

export default function AppText({ style, ...props }) {
  // Flatten style (handles array or object)
  const flattenedStyle = StyleSheet.flatten(style) || {};

  let fontFamily = 'GoogleSans-Regular';

  if (
    flattenedStyle.fontWeight === 'bold' ||
    flattenedStyle.fontWeight === '700' ||
    flattenedStyle.fontWeight === 700 ||
    flattenedStyle.fontWeight === '800' ||
    flattenedStyle.fontWeight === 800
  ) {
    fontFamily = 'GoogleSans-Bold';
  }

  // Remove fontWeight so RN doesn't override
  const { fontWeight, ...restStyle } = flattenedStyle;

  return (
    <Text
      {...props}
      style={[{ fontFamily }, restStyle]}
    />
  );
}
