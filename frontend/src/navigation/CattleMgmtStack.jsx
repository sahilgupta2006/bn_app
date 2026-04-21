import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import CattleMgmtHomeScreen from "../screens/owner/cattle_management/CattleMgmtHomeScreen";
import HerdStatusScreen from "../screens/owner/cattle_management/HerdStatusScreen";
import AddCattleScreen from "../screens/owner/cattle_management/AddCattleScreen";

import EditCattleScreen from "../screens/owner/cattle_management/EditCattleScreen";
import CattleDetailScreen from "../screens/owner/cattle_management/CattleDetailScreen";
import useLanguageModal from "../hooks/useLanguageModal";

const Stack = createNativeStackNavigator();

export default function CattleMgmtStack() {
  const { LanguageModal, languageHeaderButton } = useLanguageModal();

  return (
    <>
      <Stack.Navigator screenOptions={{title: "Cattle Management", 
        headerStyle: {
          backgroundColor: "green"
        },
        headerTintColor :"white",
        headerRight: () => languageHeaderButton,
      }}>
        <Stack.Screen
          name="CattleHome"
          component={CattleMgmtHomeScreen}
          options={{ title: "Cattle Management" }}
        />

        <Stack.Screen
          name="HerdStatus"
          component={HerdStatusScreen}
          options={{ title: "My Herd" }}
        />

        <Stack.Screen
          name="AddCattle"
          component={AddCattleScreen}
          options={{ title: "Add Cattle" }}
        />

        <Stack.Screen
          name="EditCattle"
          component={EditCattleScreen}
          options={{ title: "Edit Cattle" }}
        />

        <Stack.Screen
          name="CattleDetail"
          component={CattleDetailScreen}
          options={{ title: "Cattle Details" }}
          />

      </Stack.Navigator>
      <LanguageModal />
    </>
  );
}
