import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import DoctorHomeScreen from "../screens/doctor/DoctorHomeScreen";

const Stack = createNativeStackNavigator();

export default function DoctorHomeStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="DoctorHome"
        component={DoctorHomeScreen}
        options={{
          headerShown: true, // tabs already show context
        }}
      />
    </Stack.Navigator>
  );
}
