import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import OwnerProfileScreen from "../screens/owner/profile/OwnerProfileScreen";
import EditOwnerProfileScreen from "../screens/owner/profile/EditOwnerProfileScreen";
import { colors } from "../theme/colors";

const Stack = createNativeStackNavigator();

export default function OwnerProfileStack() {
  return (
    <Stack.Navigator 
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: "bold" },
      }}
    >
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
  );
}
