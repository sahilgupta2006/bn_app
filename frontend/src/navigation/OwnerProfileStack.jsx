import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import OwnerProfileScreen from "../screens/owner/profile/OwnerProfileScreen";
import EditOwnerProfileScreen from "../screens/owner/profile/EditOwnerProfileScreen";
import useLanguageModal from "../hooks/useLanguageModal";

const Stack = createNativeStackNavigator();

export default function OwnerProfileStack() {
  const { LanguageModal, languageHeaderButton } = useLanguageModal();

  return (
    <>
      <Stack.Navigator screenOptions={{
        headerStyle: {
          backgroundColor: "green"
        },
        headerTintColor: "white",
        headerRight: () => languageHeaderButton,
      }}>
        <Stack.Screen
          name="OwnerProfile"
          component={OwnerProfileScreen}
          options={{ title: "Profile" }}
        />
        <Stack.Screen
          name="EditOwnerProfile"
          component={EditOwnerProfileScreen}
          options={{
            title: "Edit Profile",
          }}
        />
      </Stack.Navigator>
      <LanguageModal />
    </>
  );
}
