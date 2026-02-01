import React, { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import auth from "@react-native-firebase/auth";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(false);
 
  useEffect(() => {
    const unsubscribe = auth().onAuthStateChanged(async (firebaseUser) => {
      if (isDemo) return;

      setUser(firebaseUser);

      if (firebaseUser) {
        const storedRole = await AsyncStorage.getItem("role");
        setRole(storedRole);
      } else {
        setRole(null);
      }

      setLoading(false);
    });

    return unsubscribe;
  }, [isDemo]);

  const login = async (userRole) => {
    await AsyncStorage.setItem("role", userRole);
    setRole(userRole);
  };

  const demoLogin = async (userRole) => {
    setIsDemo(true);
    setUser({ uid: 'demo_user', phoneNumber: '+919999999999' });
    await AsyncStorage.setItem("role", userRole);
    setRole(userRole);
    setLoading(false);
  };

  const logout = async () => {
    if (isDemo) {
        setIsDemo(false);
    } else {
        await auth().signOut();
    }
    await AsyncStorage.clear();
    setUser(null);
    setRole(null);
  };

  return (
    <AuthContext.Provider value={{ user, role, loading, login, logout, demoLogin }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
