import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import DoctorLicensesScreen from "../screens/doctor/licenses/DoctorLicensesListScreen";
import AddDoctorLicenseScreen from "../screens/doctor/licenses/AddDoctorLicenseScreen";
import EditDoctorLicenseScreen from "../screens/doctor/licenses/EditDoctorLicenseScreen";
import useLanguageModal from "../hooks/useLanguageModal";

const Stack = createNativeStackNavigator();

export default function DoctorLicensesStack() {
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
          name="DoctorLicenses"
          component={DoctorLicensesScreen}
          options={{ title: "My Licenses" }}
        />

        <Stack.Screen
          name="AddDoctorLicense"
          component={AddDoctorLicenseScreen}
          options={{ title: "Add License" }}
        />

        <Stack.Screen
          name="EditDoctorLicense"
          component={EditDoctorLicenseScreen}
          options={{ title: "Edit License" }}
        />
      </Stack.Navigator>
      <LanguageModal />
    </>
  );
}
