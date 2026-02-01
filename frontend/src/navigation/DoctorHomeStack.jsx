import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import DoctorHomeScreen from "../screens/doctor/DoctorHomeScreen";
import { colors } from "../theme/colors";

const Stack = createNativeStackNavigator();

export default function DoctorHomeStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: "bold" },
      }}
    >
      <Stack.Screen
        name="DoctorHome"
        component={DoctorHomeScreen}
        options={{
          title: "Home" // tabs already show context
        }}
      />
    </Stack.Navigator>
  );
}
