import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";

import OwnerProfileScreen from "../screens/owner/profile/OwnerProfileScreen";
import EditOwnerProfileScreen from "../screens/owner/profile/EditOwnerProfileScreen";
import useLanguageModal from "../hooks/useLanguageModal";

const Stack = createNativeStackNavigator();

export default function OwnerProfileStack() {
  const { LanguageModal, languageHeaderButton } = useLanguageModal();
  const { t } = useTranslation();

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
          options={{ title: t('nav_profile') }}
        />
        <Stack.Screen
          name="EditOwnerProfile"
          component={EditOwnerProfileScreen}
          options={{
            title: t('edit_your_profile'),
          }}
        />
      </Stack.Navigator>
      <LanguageModal />
    </>
  );
}
