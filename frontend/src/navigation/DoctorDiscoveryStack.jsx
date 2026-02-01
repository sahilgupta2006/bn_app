import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import DoctorDetailsScreen from "../screens/owner/doctor_discovery/DoctorDetailsScreen";
import FindDoctorsScreen from "../screens/owner/doctor_discovery/FindDoctorsScreen";
import DoctorsOnMapScreen from "../screens/owner/doctor_discovery/DoctorsOnMapScreen";
import { colors } from "../theme/colors";

const Stack = createNativeStackNavigator();

export default function DoctorDiscoveryStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: "bold" },
      }}
    >
      <Stack.Screen name="FindDoctors" options={{title: "Find Doctors"}} component={FindDoctorsScreen} />
      <Stack.Screen name="ViewDoctor" options={{title: "View Doctor"}} component={DoctorDetailsScreen} />
      <Stack.Screen name="DoctorsOnMap" options={{title: "Doctors On The Map"}} component={DoctorsOnMapScreen}/>
    </Stack.Navigator>
  );
}
