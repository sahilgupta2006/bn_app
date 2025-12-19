import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import RoleSelectScreen from "../screens/auth/RoleSelectScreen";
import LoginScreen from "../screens/auth/LoginScreen";
import SignupScreen from "../screens/auth/SignupScreen";

const Stack = createNativeStackNavigator();

export default function AuthStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="RoleSelect" component={RoleSelectScreen} options={{ title: "BigNano" }}/>
      <Stack.Screen name="Login" component={LoginScreen} options={({ route }) => ({ 
          title: `Login as ${route.params?.role === 'owner' ? 'Cattle Owner' : 'Doctor'}` 
        })}/>
      <Stack.Screen name="Signup" component={SignupScreen} options={{ title: "Sign Up" }}/>
    </Stack.Navigator>
  );
}
