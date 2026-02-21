import { useEffect } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { AuthProvider } from "./src/context/AuthContext";
import RootNavigator from "./src/navigation/RootNavigator";

import { Platform, Alert } from "react-native";

import { SafeAreaProvider } from "react-native-safe-area-context";
import { authService } from "./src/api/authService";

import messaging from "@react-native-firebase/messaging";

export default function App() {
  async function requestPermission() {
    if (Platform.OS === 'android' && Platform.Version >= 33) {
      await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
      );
    }

    await messaging().requestPermission();
  }

  useEffect(() => {
    requestPermission();
  }, []);

  useEffect(() => {
    const unsubscribe = messaging().onTokenRefresh(async token => {
      console.log("New FCM Token:", token);

      await authService.updateFcm({
        fcm_token: token
      });
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    const unsubscribe = messaging().onMessage(async remoteMessage => {
      console.log("Foreground message:", remoteMessage);

      Alert.alert(
        remoteMessage.notification?.title || "Notification",
        remoteMessage.notification?.body || ""
      );
    });

    return unsubscribe;
  }, []);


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
