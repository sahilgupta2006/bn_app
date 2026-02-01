import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import RoleSelectScreen from "../screens/auth/RoleSelectScreen";
import LoginScreen from "../screens/auth/LoginScreen";
import SignupScreen from "../screens/auth/SignupScreen";
import EnterPhoneScreen from "../screens/auth/EnterPhoneScreen";
import { colors } from "../theme/colors";

const Stack = createNativeStackNavigator();

export default function AuthStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: "bold" },
      }}
    >
      <Stack.Screen name="RoleSelect" component={RoleSelectScreen} options={{ title: "BigNano" }}/>
      <Stack.Screen name="Login" component={LoginScreen} options={({ route }) => ({ 
          title: `Login as ${route.params?.role === 'owner' ? 'Cattle Owner' : 'Doctor'}` 
        })}/>
      <Stack.Screen name="Signup" component={SignupScreen} options={{ title: "Sign Up" }}/>
      <Stack.Screen name="EnterPhone" component={EnterPhoneScreen} options={{ title: "Verify Phone" }}></Stack.Screen>
    </Stack.Navigator>
  );
}
