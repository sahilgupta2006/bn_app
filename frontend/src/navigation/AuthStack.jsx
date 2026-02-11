import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import RoleSelectScreen from "../screens/auth/RoleSelectScreen";
import LoginScreen from "../screens/auth/LoginScreen";
import SignupScreen from "../screens/auth/SignupScreen";
import EnterPhoneScreen from "../screens/auth/EnterPhoneScreen";

const Stack = createNativeStackNavigator();

export default function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{
      headerStyle: {
          backgroundColor: "green"
        },
        headerTintColor: "white"
    }}>
      <Stack.Screen name="RoleSelect" component={RoleSelectScreen} options={{ title: "Bignano" }}/>
      <Stack.Screen name="Login" component={LoginScreen} options={({ route }) => ({ 
          title: `Login as ${route.params?.role === 'owner' ? 'Cattle Owner' : 'Doctor'}` 
        })}/>
      <Stack.Screen name="Signup" component={SignupScreen} options={{ title: "Sign Up" }}/>
      <Stack.Screen name="EnterPhone" component={EnterPhoneScreen}></Stack.Screen>
    </Stack.Navigator>
  );
}
