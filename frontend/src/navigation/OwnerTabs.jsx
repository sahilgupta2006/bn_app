import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StyleSheet, Text, View } from 'react-native';
import OwnerHomeStack from '../navigation/OwnerHomeStack';
import OwnerMapScreen from '../screens/owner/OwnerMapScreen';
import OwnerProfileStack from "../navigation/OwnerProfileStack";

const Tab = createBottomTabNavigator();

export default function OwnerTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: true,
        headerStyle: { backgroundColor: '#F5F7FA', elevation: 0, shadowOpacity: 0 },
        headerTitleStyle: { fontWeight: '800', color: '#1A1C1E', fontSize: 20 },
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: '#2196F3',
        tabBarInactiveTintColor: '#94A3B8',
        tabBarShowLabel: true,
        tabBarLabelStyle: { fontWeight: '600', fontSize: 12, marginBottom: 5 },
      }}
    >
      <Tab.Screen 
        name="Home" 
        component={OwnerHomeStack} 
        options={{ tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20 }}>🏠</Text> ,
      headerShown: false}}
      />
      <Tab.Screen 
        name="Map" 
        component={OwnerMapScreen} 
        options={{ tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20 }}>📍</Text> }}
      />
      <Tab.Screen
        name="Profile"
        component={OwnerProfileStack}
        options={{
          tabBarIcon: ({ color }) => (
            <Text style={{ color, fontSize: 20 }}>👤</Text>
          ),
        }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#FFFFFF',
    height: 70,
    borderTopWidth: 0,
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    paddingBottom: 10,
  },
});