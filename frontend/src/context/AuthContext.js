import React, { createContext, useContext, useEffect, useState } from "react";
import { Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import auth from "@react-native-firebase/auth";
import apiClient from "../api/client";
import i18n from "../i18n";
import { GoogleSignin } from "@react-native-google-signin/google-signin";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    GoogleSignin.configure({
      webClientId: "1056217142242-fsgnrvmma08bc9i2iv2hrtflrqobokf9.apps.googleusercontent.com",
      offlineAccess: true
    });
  }, []);
 
  useEffect(() => {
    const unsubscribe = auth().onAuthStateChanged(async (firebaseUser) => {
      setUser(firebaseUser);

      if (firebaseUser) {
        const storedRole = await AsyncStorage.getItem("role");
        setRole(storedRole);

        // Fetch user profile to sync language preference from backend
        try {
          const endpoint = (storedRole || "").toLowerCase() === "doctor" ? "/doctors/me" : "/owners/me";
          const res = await apiClient.get(endpoint);
          const data = res.data;
          
          if (data && data.language_pref) {
            const currentLang = await AsyncStorage.getItem('@app_language');
            if (currentLang !== data.language_pref) {
              await i18n.changeLanguage(data.language_pref);
              await AsyncStorage.setItem('@app_language', data.language_pref);
            }
          }
        } catch (e) {
          console.warn("Failed to sync language preference from backend:", e);
        }

      } else {
        setRole(null);
      }

      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const login = async (userRole) => {
    await AsyncStorage.setItem("role", userRole);
    setRole(userRole);
  };

  const logout = async () => {
    try {
      // Firebase's signOut() operates locally and doesn't throw network errors.
      // We manually check for an active internet connection first.
      try {
        await fetch("https://www.google.com", { method: "HEAD" });
      } catch (networkError) {
        throw new Error("NETWORK_UNREACHABLE");
      }

      await auth().signOut();
      
      try {
        // The native Google SDK won't let us sign out if the client isn't connected (e.g. after an app restart).
        // By signing in silently first, we force the client to connect to the cached account,
        // which then allows our revokeAccess and signOut commands to successfully destroy it!
        await GoogleSignin.signInSilently();
        await GoogleSignin.revokeAccess();
        await GoogleSignin.signOut();
      } catch (e) {
        // If signInSilently fails, it means there's no cached account anyway, so the picker will show naturally.
      }

      await AsyncStorage.clear();
      setUser(null);
      setRole(null);
    } catch (error) {
      console.error("Logout error", error);
      Alert.alert(
        i18n.t("logout_failed", "Logout Failed"), 
        i18n.t("logout_failed_desc", "Could not reach the servers to securely log you out. Please try again later.")
      );
    }
  };

  const signInWithGoogle = async () => {
    try {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      
      try {
        await GoogleSignin.signInSilently();
        await GoogleSignin.revokeAccess();
        await GoogleSignin.signOut();
      } catch (e) {
        // If signInSilently fails, it means there's no cached account anyway, so the picker will show naturally.
      }

      const response = await GoogleSignin.signIn();
      
      if (response.type === 'success') {
        const { idToken } = response.data;
        const googleCredential = auth.GoogleAuthProvider.credential(idToken);
        const userCredential = await auth().signInWithCredential(googleCredential);
        return userCredential;
      } else {
        throw new Error('Sign in was cancelled or failed.');
      }
    } catch (error) {
      console.error("Google Sign-In Error: ", error);
      throw error;
    }
  };

  return (
    <AuthContext.Provider value={{ user, role, loading, login, logout, signInWithGoogle }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
