import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import DoctorHomeScreen from "../screens/doctor/DoctorHomeScreen";

const Stack = createNativeStackNavigator();

export default function DoctorHomeStack() {
  return (
    <Stack.Navigator screenOptions={{
      headerTintColor: "white",
      headerStyle: {
        backgroundColor: "green"
      }
    }}>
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
