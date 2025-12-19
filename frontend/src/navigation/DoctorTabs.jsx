// navigation/DoctorTabs.js
import React from "react";
import { Text } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import DoctorHomeStack from "./DoctorHomeStack";
import DoctorProfileStack from "./DoctorProfileStack";

const Tab = createBottomTabNavigator();

export default function DoctorTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          height: 60,
          paddingBottom: 8,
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
