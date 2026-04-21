import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";


import DoctorDetailsScreen from "../screens/owner/doctor_discovery/DoctorDetailsScreen";
import FindDoctorsScreen from "../screens/owner/doctor_discovery/FindDoctorsScreen";
import DoctorsOnMapScreen from "../screens/owner/doctor_discovery/DoctorsOnMapScreen";
import BookAppointmentScreen from "../screens/owner/doctor_discovery/BookAppointmentScreen";
import useLanguageModal from "../hooks/useLanguageModal";

const Stack = createNativeStackNavigator();

export default function DoctorDiscoveryStack() {
  const { LanguageModal, languageHeaderButton } = useLanguageModal();

  return (
    <>
      <Stack.Navigator screenOptions={{
        headerStyle: {
          backgroundColor:"green"
        }, 
        headerTintColor: "white",
        headerRight: () => languageHeaderButton,
      }}>
        <Stack.Screen name="FindDoctors" options={{title: "Find Doctors"}} component={FindDoctorsScreen} />
        <Stack.Screen name="ViewDoctor" options={{title: "View Doctor"}} component={DoctorDetailsScreen} />
        <Stack.Screen name="DoctorsOnMap" options={{title: "Doctors On The Map"}} component={DoctorsOnMapScreen}/>
        <Stack.Screen name="BookAppointment" options={{title: "Request Appointment"}} component={BookAppointmentScreen}/>
      </Stack.Navigator>
      <LanguageModal />
    </>
  );
}
