import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";
import DoctorHomeScreen from "../screens/doctor/DoctorHomeScreen";

import ViewAppointmentRequest from "../screens/doctor/appointment_handling/ViewAppointmentRequest";
import CompleteAppointmentScreen from "../screens/doctor/appointment_handling/CompleteAppointmentScreen";
import CattleAnalyticsScreen from "../screens/doctor/appointment_handling/CattleAnalyticsScreen";
import ViewNotificationList from "../screens/doctor/notifications/ViewNotificationList";
import DoctorAppointmentsHistory from "../screens/doctor/appointment_handling/DoctorAppointmentsHistory";
import useLanguageModal from "../hooks/useLanguageModal";

const Stack = createNativeStackNavigator();

export default function DoctorHomeStack() {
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
          name="DoctorHome"
          component={DoctorHomeScreen}
          options={{
            title: t('nav_home')
          }}
        />

        <Stack.Screen 
          name="ViewAppointmentRequest"
          component={ViewAppointmentRequest}
          options={{title:t('nav_view_appt_req')}}
        />

        <Stack.Screen 
          name="CompleteAppointmentScreen"
          component={CompleteAppointmentScreen}
          options={{title:t('nav_complete_appt')}}
        />

        <Stack.Screen
          name="ViewNotificationList"
          component={ViewNotificationList}
          options={{ title: t('notifications') }}
        />

        <Stack.Screen
          name="DoctorAppointmentsHistory"
          component={DoctorAppointmentsHistory}
          options={{ title: t('prev_medical_visits') }}
        />

        <Stack.Screen
          name="CattleAnalyticsScreen"
          component={CattleAnalyticsScreen}
          options={{ title: t('nav_cattle_analytics') }}
        />
      </Stack.Navigator>
      <LanguageModal />
    </>
  );
}
