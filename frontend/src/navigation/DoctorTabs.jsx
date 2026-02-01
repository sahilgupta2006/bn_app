// navigation/DoctorTabs.js
import React from "react";
import { Text } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

import DoctorHomeStack from "./DoctorHomeStack";
import DoctorProfileStack from "./DoctorProfileStack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../theme/colors";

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
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: "600",
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.gray,
      }}
    >
      <Tab.Screen
        name="DoctorHomeTab"
        component={DoctorHomeStack}
        options={{
          headerShown: false,
          title: "Home",
          tabBarIcon: ({ focused, color, size }) => (
            <Icon name={focused ? "hospital-building" : "hospital-building"} size={24} color={color} />
          ),
        }}
      />

      <Tab.Screen
        name="DoctorProfileTab"
        component={DoctorProfileStack}
        options={{
          title: "Profile",
          tabBarIcon: ({ focused, color, size }) => (
            <Icon name={focused ? "doctor" : "doctor"} size={24} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}
