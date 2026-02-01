// navigation/DoctorProfileStack.js
import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import DoctorProfileScreen from "../screens/doctor/profile/DoctorProfileScreen";
import DoctorLicensesScreen from "../screens/doctor/licenses/DoctorLicensesListScreen";
import DoctorQualificationsScreen from "../screens/doctor/qualifications/DoctorQualificationsListScreen";
import EditDoctorProfileScreen from "../screens/doctor/profile/EditDoctorProfileScreen";
import DoctorLicensesStack from "./DoctorLicensesStack";
import DoctorQualificationsStack from "./DoctorQualificationsStack";
import { colors } from "../theme/colors";


const Stack = createNativeStackNavigator();

export default function DoctorProfileStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: "bold" },
      }}
    >
      <Stack.Screen
        name="DoctorProfile"
        component={DoctorProfileScreen}
        options={{ title: "Profile" }}
      />

      <Stack.Screen
        name="DoctorLicensesStack"
        component={DoctorLicensesStack}
        options={{ headerShown: false }}
      />

      <Stack.Screen
        name="DoctorQualificationsStack"
        component={DoctorQualificationsStack}
        options={{ headerShown: false }}
        />

      <Stack.Screen
        name="EditDoctorProfile"
        component={EditDoctorProfileScreen}
        options={{ title: "Edit Profile" }}
      />
    </Stack.Navigator>
  );
}
