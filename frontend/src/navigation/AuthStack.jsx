import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";
import RoleSelectScreen from "../screens/auth/RoleSelectScreen";
import LoginScreen from "../screens/auth/LoginScreen";
import SignupScreen from "../screens/auth/SignupScreen";
import EnterPhoneScreen from "../screens/auth/EnterPhoneScreen";
import useLanguageModal from "../hooks/useLanguageModal";

const Stack = createNativeStackNavigator();

export default function AuthStack() {
  const { LanguageModal, languageHeaderButton } = useLanguageModal();
  const { t } = useTranslation();

  return (
    <>
      <Stack.Navigator screenOptions={{
        headerStyle: {
            backgroundColor: "green"
          },
          headerTintColor: "white",
          headerRight: () => languageHeaderButton,
      }}>
        <Stack.Screen name="RoleSelect" component={RoleSelectScreen} options={{ title: "Bignano" }}/>
        <Stack.Screen name="Login" component={LoginScreen} options={({ route }) => ({ 
            title: route.params?.role === 'owner' ? t('login_as_owner') : t('login_as_doctor')
          })}/>
        <Stack.Screen name="Signup" component={SignupScreen} options={{ title: t('sign_up') }}/>
        <Stack.Screen name="EnterPhone" component={EnterPhoneScreen} options={{ title: t('sign_up') }}></Stack.Screen>
      </Stack.Navigator>
      <LanguageModal />
    </>
  );
}
