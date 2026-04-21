import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import DoctorQualificationsScreen from "../screens/doctor/qualifications/DoctorQualificationsListScreen";
import AddDoctorQualificationScreen from "../screens/doctor/qualifications/AddDoctorQualificationScreen";
import EditDoctorQualificationScreen from "../screens/doctor/qualifications/EditDoctorQualificationScreen";
import useLanguageModal from "../hooks/useLanguageModal";

const Stack = createNativeStackNavigator();

export default function DoctorQualificationsStack() {
  const { LanguageModal, languageHeaderButton } = useLanguageModal();

  return (
    <>
      <Stack.Navigator screenOptions={{
        headerTintColor: "white",
        headerStyle: {
          backgroundColor: "green"
        },
        headerRight: () => languageHeaderButton,
      }}>
        <Stack.Screen
          name="DoctorQualifications"
          component={DoctorQualificationsScreen}
          options={{ title: "Qualifications" }}
        />

        <Stack.Screen
          name="AddDoctorQualification"
          component={AddDoctorQualificationScreen}
          options={{ title: "Add Qualification" }}
        />

        <Stack.Screen
          name="EditDoctorQualification"
          component={EditDoctorQualificationScreen}
          options={{ title: "Edit Qualification" }}
        />
      </Stack.Navigator>
      <LanguageModal />
    </>
  );
}
