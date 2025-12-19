import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import OwnerHomeScreen from "../screens/owner/OwnerHomeScreen";
import HerdStatusScreen from "../screens/owner/cattles/HerdStatusScreen";
import AddCattleScreen from "../screens/owner/cattles/AddCattleScreen";

import EditCattleScreen from "../screens/owner/cattles/EditCattleScreen";
import CattleDetailScreen from "../screens/owner/cattles/CattleDetailScreen";

const Stack = createNativeStackNavigator();

export default function OwnerHomeStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="OwnerHome"
        component={OwnerHomeScreen}
        options={{ title: "Home" }}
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

    
  );
}
