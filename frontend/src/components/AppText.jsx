import React from 'react';
import { Text, StyleSheet } from 'react-native';

export default function AppText({ style, ...props }) {
  const flattenedStyle = StyleSheet.flatten(style) || {};
  return (
    <Text
      {...props}
      style={flattenedStyle}
    />
  );
}
