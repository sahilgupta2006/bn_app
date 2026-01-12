/**
 * @format
 */

import 'react-native-gesture-handler';
import 'react-native-reanimated';

import React from 'react';
import { AppRegistry, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import App from './App';
import { name as appName } from './app.json';

const Root = () => (
  <GestureHandlerRootView style={styles.container}>
    <App />
  </GestureHandlerRootView>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

AppRegistry.registerComponent(appName, () => Root);
