// navigation/DoctorTabs.js
import React from "react";
import { Text } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import DoctorHomeStack from "./DoctorHomeStack";
import DoctorProfileStack from "./DoctorProfileStack";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const Tab = createBottomTabNavigator();

export default function DoctorTabs() {

  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          height: 60+insets.bottom,
          paddingBottom: insets.bottom,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: "600",
        },
      }}
    >
      <Tab.Screen
        name="DoctorHomeTab"
        component={DoctorHomeStack}
        options={{
          headerShown: false,
          title: "Home",
          tabBarIcon: ({ focused }) => (
            <Text style={{ fontSize: 20 }}>
              {focused ? "🏥" : "🏨"}
            </Text>
          ),
        }}
      />

      <Tab.Screen
        name="DoctorProfileTab"
        component={DoctorProfileStack}
        options={{
          title: "Profile",
          tabBarIcon: ({ focused }) => (
            <Text style={{ fontSize: 20 }}>
              {focused ? "👨‍⚕️" : "🩺"}
            </Text>
          ),
        }}
      />
    </Tab.Navigator>
  );
}
