import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";

import DoctorQualificationsScreen from "../screens/doctor/qualifications/DoctorQualificationsListScreen";
import AddDoctorQualificationScreen from "../screens/doctor/qualifications/AddDoctorQualificationScreen";
import EditDoctorQualificationScreen from "../screens/doctor/qualifications/EditDoctorQualificationScreen";
import useLanguageModal from "../hooks/useLanguageModal";

const Stack = createNativeStackNavigator();

export default function DoctorQualificationsStack() {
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
          name="DoctorQualifications"
          component={DoctorQualificationsScreen}
          options={{ title: t('nav_qualifications') }}
        />

        <Stack.Screen
          name="AddDoctorQualification"
          component={AddDoctorQualificationScreen}
          options={{ title: t('nav_add_qualification') }}
        />

        <Stack.Screen
          name="EditDoctorQualification"
          component={EditDoctorQualificationScreen}
          options={{ title: t('nav_edit_qualification') }}
        />
      </Stack.Navigator>
      <LanguageModal />
    </>
  );
}
