import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import DoctorHomeScreen from "../screens/doctor/DoctorHomeScreen";
import DoctorProfileScreen from "../screens/doctor/profile/DoctorProfileScreen";

const Stack = createNativeStackNavigator();

export default function DoctorStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="DoctorHome" component={DoctorHomeScreen} />
      <Stack.Screen name="DoctorProfile" component={DoctorProfileScreen} />
    </Stack.Navigator>
  );
}
