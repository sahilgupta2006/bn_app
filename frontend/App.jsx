import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { AuthProvider } from "./src/context/AuthContext";
import RootNavigator from "./src/navigation/RootNavigator";

import { SafeAreaProvider } from "react-native-safe-area-context";

export default function App() {
  console.log("APP STARTED");
  return (
    <AuthProvider>
      <SafeAreaProvider>
        <NavigationContainer>
          <RootNavigator />
        </NavigationContainer>  
      </SafeAreaProvider>
    </AuthProvider>
  );
}
