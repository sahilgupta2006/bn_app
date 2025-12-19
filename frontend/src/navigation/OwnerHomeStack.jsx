import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import OwnerHomeScreen from "../screens/owner/OwnerHomeScreen";
import HerdStatusScreen from "../screens/owner/HerdStatusScreen";
import AddCattleScreen from "../screens/owner/AddCattleScreen";

import EditCattleScreen from "../screens/owner/EditCattleScreen";
import CattleDetailScreen from "../screens/owner/CattleDetailScreen";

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
