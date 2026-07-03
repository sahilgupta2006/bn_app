import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";
import CattleMgmtHomeScreen from "../screens/owner/cattle_management/CattleMgmtHomeScreen";
import HerdStatusScreen from "../screens/owner/cattle_management/HerdStatusScreen";
import AddCattleScreen from "../screens/owner/cattle_management/AddCattleScreen";

import EditCattleScreen from "../screens/owner/cattle_management/EditCattleScreen";
import CattleDetailScreen from "../screens/owner/cattle_management/CattleDetailScreen";
import useLanguageModal from "../hooks/useLanguageModal";

const Stack = createNativeStackNavigator();

export default function CattleMgmtStack() {
  const { LanguageModal, languageHeaderButton } = useLanguageModal();
  const { t } = useTranslation();

  return (
    <>
      <Stack.Navigator screenOptions={{title: t('nav_cattle_mgmt'), 
        headerStyle: {
          backgroundColor: "green"
        },
        headerTintColor :"white",
        headerRight: () => languageHeaderButton,
      }}>
        <Stack.Screen
          name="CattleHome"
          component={CattleMgmtHomeScreen}
          options={{ title: t('nav_cattle_mgmt') }}
        />

        <Stack.Screen
          name="HerdStatus"
          component={HerdStatusScreen}
          options={{ title: t('nav_my_herd') }}
        />

        <Stack.Screen
          name="AddCattle"
          component={AddCattleScreen}
          options={{ title: t('nav_add_cattle') }}
        />

        <Stack.Screen
          name="EditCattle"
          component={EditCattleScreen}
          options={{ title: t('nav_edit_cattle') }}
        />

        <Stack.Screen
          name="CattleDetail"
          component={CattleDetailScreen}
          options={{ title: t('nav_cattle_details') }}
          />

      </Stack.Navigator>
      <LanguageModal />
    </>
  );
}
