import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import OwnerProfileScreen from "../screens/owner/profile/OwnerProfileScreen";
import EditOwnerProfileScreen from "../screens/owner/profile/EditOwnerProfileScreen";

const Stack = createNativeStackNavigator();

export default function OwnerProfileStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="OwnerProfile"
        component={OwnerProfileScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="EditOwnerProfile"
        component={EditOwnerProfileScreen}
        options={{
          title: "Edit Profile",
        }}
      />
    </Stack.Navigator>
  );
}
