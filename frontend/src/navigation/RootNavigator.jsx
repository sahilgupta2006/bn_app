    import React from "react";
    import { ActivityIndicator, View } from "react-native";
    import { NavigationContainer } from "@react-navigation/native";
    import { useAuth } from "../context/AuthContext";
    import AuthStack from "./AuthStack";
    import DoctorStack from "./DoctorStack";
    import OwnerTabs from "./OwnerTabs";
    import DoctorTabs from "./DoctorTabs";

    export default function RootNavigator() {
      const { user, role, loading } = useAuth();

      if (loading) { 
        return (
          <View style={{ flex: 1, justifyContent: "center" }}>
            <ActivityIndicator size="large" />
          </View>
        );
      }

      if (!user) return <AuthStack />;
      if (!role) return <AuthStack />;

      return role === "owner" ? <OwnerTabs /> : <DoctorTabs />;
    }

