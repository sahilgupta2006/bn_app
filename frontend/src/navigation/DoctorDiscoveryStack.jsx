import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import DoctorDetailsScreen from "../screens/owner/doctor_discovery/DoctorDetailsScreen";
import FindDoctorsScreen from "../screens/owner/doctor_discovery/FindDoctorsScreen";

const Stack = createNativeStackNavigator();

export default function DoctorDiscoveryStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="FindDoctors" options={{title: "Find Doctors"}} component={FindDoctorsScreen} />
      <Stack.Screen name="ViewDoctor" options={{title: "View Doctor"}} component={DoctorDetailsScreen} />
    </Stack.Navigator>
  );
}
