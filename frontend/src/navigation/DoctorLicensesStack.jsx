import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";

import DoctorLicensesScreen from "../screens/doctor/licenses/DoctorLicensesListScreen";
import AddDoctorLicenseScreen from "../screens/doctor/licenses/AddDoctorLicenseScreen";
import EditDoctorLicenseScreen from "../screens/doctor/licenses/EditDoctorLicenseScreen";
import useLanguageModal from "../hooks/useLanguageModal";

const Stack = createNativeStackNavigator();

export default function DoctorLicensesStack() {
  const { LanguageModal, languageHeaderButton } = useLanguageModal();
  const { t } = useTranslation();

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
          options={{ title: t('nav_my_licenses') }}
        />

        <Stack.Screen
          name="AddDoctorLicense"
          component={AddDoctorLicenseScreen}
          options={{ title: t('nav_add_license') }}
        />

        <Stack.Screen
          name="EditDoctorLicense"
          component={EditDoctorLicenseScreen}
          options={{ title: t('nav_edit_license') }}
        />
      </Stack.Navigator>
      <LanguageModal />
    </>
  );
}
