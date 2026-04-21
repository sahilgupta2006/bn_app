// navigation/DoctorTabs.js
import React from "react";
import { Text } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import DoctorHomeStack from "./DoctorHomeStack";
import DoctorProfileStack from "./DoctorProfileStack";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import AppText from "../components/AppText";
import HomeIcon from "../components/icons/HomeIcon";
import DoctorIcon from "../components/icons/DoctorIcon";
import ViewAppointmentRequest from "../screens/doctor/appointment_handling/ViewAppointmentRequest";
import useLanguageModal from "../hooks/useLanguageModal";

const Tab = createBottomTabNavigator();

export default function DoctorTabs() {

  const insets = useSafeAreaInsets();
  const { LanguageModal, languageHeaderButton } = useLanguageModal();

  return (
    <>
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
          headerRight: () => languageHeaderButton,
        }}
      >
        <Tab.Screen
          name="DoctorHomeTab"
          component={DoctorHomeStack}
          options={{
            headerShown: false,
            title: "Home",
            tabBarIcon: ({ focused }) => (
              <HomeIcon size={26} />
            ),
          }}
        />

        <Tab.Screen
          name="DoctorProfileTab"
          component={DoctorProfileStack}
          options={{
            title: "Profile",
            tabBarIcon: ({ focused }) => (
              <DoctorIcon size={26} />
            ),
          }}
        />
      </Tab.Navigator>
      <LanguageModal />
    </>
  );
}
