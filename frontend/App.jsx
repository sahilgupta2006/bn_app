import { useEffect } from "react";
import './src/i18n'; // Initialize i18next
import { NavigationContainer, useNavigation } from "@react-navigation/native";
import { AuthProvider } from "./src/context/AuthContext";
import RootNavigator from "./src/navigation/RootNavigator";

import NotificationHandler from "./src/handlers/NotificationHandler";

import { TouchableOpacity } from "react-native";

import { SafeAreaProvider } from "react-native-safe-area-context";
import { authService } from "./src/api/authService";

import { navigate, navigationRef } from "./navigationRef";

import messaging from "@react-native-firebase/messaging";
import { AppContextProvider, useAppContext } from "./src/context/AppContext";
import Toast from "react-native-toast-message";

// import { BaseToast, ErrorToast } from 'react-native-toast-message';

import { BaseToast, ErrorToast } from 'react-native-toast-message';

const handlePressSafe = (onPress) => {
  if (!onPress) return;

  const tryNavigate = () => {
    if (navigationRef.isReady()) {
      onPress();
    } else {
      setTimeout(tryNavigate, 100);
    }
  };

  Toast.hide(); // close toast first
  tryNavigate();
};

const toastConfig = {
  success: ({ text1, text2, props }) => (
    <BaseToast
      onPress={() => handlePressSafe(props?.onPress)}  // ✅ FIX HERE
      style={{
        borderLeftWidth: 0,
        borderRadius: 16,
        marginHorizontal: 16,
        backgroundColor: '#1f2937',
        elevation: 4,
      }}
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingVertical: 12,
      }}
      text1={text1}
      text2={text2}
      text1Style={{
        fontSize: 15,
        fontWeight: '600',
        color: '#ffffff',
      }}
      text2Style={{
        fontSize: 13,
        color: '#d1d5db',
      }}
    />
  ),

  error: ({ text1, text2, props }) => (
    <BaseToast
      onPress={() => handlePressSafe(props?.onPress)}
      style={{
        borderLeftWidth: 0,
        borderRadius: 16,
        marginHorizontal: 16,
        backgroundColor: '#7f1d1d',
        elevation: 4,
      }}
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingVertical: 12,
      }}
      text1={text1}
      text2={text2}
      text1Style={{
        fontSize: 15,
        fontWeight: '600',
        color: '#ffffff',
      }}
      text2Style={{
        fontSize: 13,
        color: '#fecaca',
      }}
    />
  ),

  info: ({ text1, text2, props }) => (
    <BaseToast
      onPress={() => handlePressSafe(props?.onPress)}
      style={{
        borderLeftWidth: 0,
        borderRadius: 16,
        marginHorizontal: 16,
        backgroundColor: '#1e3a8a',
        elevation: 4,
      }}
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingVertical: 12,
      }}
      text1={text1}
      text2={text2}
      text1Style={{
        fontSize: 15,
        fontWeight: '600',
        color: '#ffffff',
      }}
      text2Style={{
        fontSize: 13,
        color: '#bfdbfe',
      }}
    />
  ),
};

export default function App() {
  //const navigation = useNavigation();


  return (
    <>
      <AuthProvider>
        <AppContextProvider >
          <SafeAreaProvider>
            <NavigationContainer ref={navigationRef}>
              <NotificationHandler />
              <RootNavigator />
            </NavigationContainer>  
          </SafeAreaProvider>
        </AppContextProvider>
      </AuthProvider>
      <Toast config={toastConfig} position="bottom" bottomOffset={80}/>
    </>
  );
}
