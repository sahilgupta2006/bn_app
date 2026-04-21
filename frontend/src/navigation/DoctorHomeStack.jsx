import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import DoctorHomeScreen from "../screens/doctor/DoctorHomeScreen";

import ViewAppointmentRequest from "../screens/doctor/appointment_handling/ViewAppointmentRequest";
import CattleAnalyticsScreen from "../screens/doctor/appointment_handling/CattleAnalyticsScreen";
import ViewNotificationList from "../screens/doctor/notifications/ViewNotificationList";
import useLanguageModal from "../hooks/useLanguageModal";

const Stack = createNativeStackNavigator();

export default function DoctorHomeStack() {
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
          name="DoctorHome"
          component={DoctorHomeScreen}
          options={{
            title: "Home"
          }}
        />

        <Stack.Screen 
          name="ViewAppointmentRequest"
          component={ViewAppointmentRequest}
          options={{title:"View Appointment Request"}}
        />

        <Stack.Screen
          name="ViewNotificationList"
          component={ViewNotificationList}
          options={{ title: "Notifications" }}
        />

        <Stack.Screen
          name="CattleAnalyticsScreen"
          component={CattleAnalyticsScreen}
          options={{ title: "Cattle Analytics" }}
        />
      </Stack.Navigator>
      <LanguageModal />
    </>
  );
}
