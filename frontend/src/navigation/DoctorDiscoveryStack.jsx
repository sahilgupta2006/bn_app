import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";


import DoctorDetailsScreen from "../screens/owner/doctor_discovery/DoctorDetailsScreen";
import FindDoctorsScreen from "../screens/owner/doctor_discovery/FindDoctorsScreen";
import DoctorsOnMapScreen from "../screens/owner/doctor_discovery/DoctorsOnMapScreen";
import BookAppointmentScreen from "../screens/owner/doctor_discovery/BookAppointmentScreen";
import useLanguageModal from "../hooks/useLanguageModal";

const Stack = createNativeStackNavigator();

export default function DoctorDiscoveryStack() {
  const { LanguageModal, languageHeaderButton } = useLanguageModal();
  const { t } = useTranslation();

  return (
    <>
      <Stack.Navigator screenOptions={{
        headerStyle: {
          backgroundColor:"green"
        }, 
        headerTintColor: "white",
        headerRight: () => languageHeaderButton,
      }}>
        <Stack.Screen name="FindDoctors" options={{title: t('nav_find_doctors')}} component={FindDoctorsScreen} />
        <Stack.Screen name="ViewDoctor" options={{title: t('nav_view_doctor')}} component={DoctorDetailsScreen} />
        <Stack.Screen name="DoctorsOnMap" options={{title: t('nav_docs_on_map')}} component={DoctorsOnMapScreen}/>
        <Stack.Screen name="BookAppointment" options={{title: t('nav_req_appt')}} component={BookAppointmentScreen}/>
      </Stack.Navigator>
      <LanguageModal />
    </>
  );
}
