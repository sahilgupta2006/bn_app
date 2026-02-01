import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import OwnerMapScreen from '../screens/owner/OwnerMapScreen';
import OwnerProfileStack from "../navigation/OwnerProfileStack";
import OwnerHomeStack from './OwnerHomeStack';

import { colors } from '../theme/colors';

const Tab = createBottomTabNavigator();

export default function OwnerTabs() {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: true,
        headerStyle: {
          backgroundColor: colors.primary,
          elevation: 0,
          shadowOpacity: 0,
        },
        headerTitleStyle: {
          fontWeight: '800',
          color: colors.white,
          fontSize: 20,
        },
        headerTintColor: colors.white,

        tabBarStyle: {
          backgroundColor: colors.surface,
          height: 60 + insets.bottom,
          paddingBottom: insets.bottom,
          borderTopWidth: 0,
          elevation: 20,
          shadowColor: colors.shadow,
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.05,
          shadowRadius: 10,
        },

        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.gray,
        tabBarShowLabel: true,
        tabBarLabelStyle: {
          fontWeight: '600',
          fontSize: 12,
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={OwnerHomeStack}
        options={{
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <Icon name="home" color={color} size={size || 24} />
          ),
        }}
      />

      <Tab.Screen
        name="Map"
        component={OwnerMapScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Icon name="map-marker" color={color} size={size || 24} />
          ),
        }}
      />

      <Tab.Screen
        name="Profile"
        component={OwnerProfileStack}
        options={{
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <Icon name="account" color={color} size={size || 24} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}
