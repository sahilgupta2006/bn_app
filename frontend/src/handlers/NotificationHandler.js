import { PermissionsAndroid } from "react-native";
import messaging from "@react-native-firebase/messaging";
import { useAppContext } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";
import { Platform } from "react-native";
import { useEffect } from "react";

import { navigate, navigationRef } from "../../navigationRef";

import { authService } from "../api/authService";
import { appointmentApi } from "../api/appointmentApi";
import Toast from "react-native-toast-message";

export default function NotificationHandler() {
    const {notifications, unread, addNotification, updateNotification, removeNotification} = useAppContext();
    const { role } = useAuth();

    let toastQueue = [];
    let isShowing = false;

    const showToastQueue = (toast) => {
      toastQueue.push(toast);
      processQueue();
    }

    const processQueue = () => {
      if (isShowing || toastQueue.length === 0) return;

      isShowing = true;
      const nextToast = toastQueue.shift();
      Toast.show({
        ...nextToast,
        onHide: () => {
          isShowing = false;
          processQueue(); 
        }
      });
    }

    const handleNavigation = (data) => {
        if (!data) return;

        const tryNavigate = () => {
            if (navigationRef.isReady()) {
            switch (data.type) {
                case "APPOINTMENT_REQUEST":
                navigate("ViewAppointmentRequest",
                    {
                        appointment_id: data.appointment_id
                    }
                );
                break;

                default: 
                console.log("Unknown notification type:", data.type);
            }
            } else {
            setTimeout(tryNavigate, 200);
            }
        };

        tryNavigate();
    };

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

      const data = remoteMessage.data;

      // Cross-role leak prevention
      if (data.target_role && role && data.target_role.toLowerCase() !== role.toLowerCase()) {
        console.log("Ignoring foreground FCM meant for another role.");
        return;
      }

      const title = remoteMessage.notification?.title || "";
      const body = remoteMessage.notification?.body || "";

      addNotification({id: data.notification_id, title: title, body: body, data: data});

      showToastQueue({
        type: 'info',
        text1: title,
        text2: body,
        props: {
          onPress: () => handleNavigation(data)
        }
      });
    });

    return unsubscribe;
  }, [role, addNotification]);

  useEffect(() => {
    const unsubscribe = messaging().onNotificationOpenedApp(async remoteMessage => {
        console.log("Background notification opened");

        const data = remoteMessage.data;
        
        // Cross-role leak prevention
        if (data.target_role && role && data.target_role.toLowerCase() !== role.toLowerCase()) {
            console.log("Ignoring background FCM meant for another role.");
            return;
        }

        const title = remoteMessage.notification?.title || "";
        const body = remoteMessage.notification?.body || "";

        addNotification({id: data.notification_id, title: title, body: body, data: data});
        handleNavigation(remoteMessage.data);
    });

    return unsubscribe;
  }, [role, addNotification]);

  useEffect(() => {
    const checkInitialNotification = async () => {
        const remoteMessage = await messaging().getInitialNotification();

        if (remoteMessage) {
            const data = remoteMessage.data;
            
            // Cross-role leak prevention
            if (data.target_role && role && data.target_role.toLowerCase() !== role.toLowerCase()) {
                console.log("Ignoring initial background FCM meant for another role.");
                return;
            }

            const title = remoteMessage.notification?.title || "";
            const body = remoteMessage.notification?.body || "";
            console.log("App opened from kill state via notification");
            addNotification({id: data.notification_id, title: title, body: body, data: data});
            handleNavigation(remoteMessage.data);
        }
    };

    checkInitialNotification();
  }, [role, addNotification]);

  return null;
}