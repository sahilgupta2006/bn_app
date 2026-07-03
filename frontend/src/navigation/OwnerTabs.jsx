import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import AppText from '../components/AppText';
import CattleMgmtStack from './CattleMgmtStack';
import OwnerProfileStack from "../navigation/OwnerProfileStack";
import OwnerHomeScreen from '../screens/owner/OwnerHomeScreen';
import OwnerHomeStack from './OwnerHomeStack';
import FindDoctorsScreen from "../screens/owner/doctor_discovery/FindDoctorsScreen";

import HomeIcon from "../components/icons/HomeIcon";
import ProfileIcon from "../components/icons/ProfileIcon";
import useLanguageModal from "../hooks/useLanguageModal";

const Tab = createBottomTabNavigator();

export default function OwnerTabs() {
  const insets = useSafeAreaInsets();
  const { LanguageModal, languageHeaderButton } = useLanguageModal();
  const { t } = useTranslation();

  return (
    <>
      <Tab.Navigator
        screenOptions={{
          headerShown: true,
          headerStyle: {
            backgroundColor: 'green',
            elevation: 0,
            shadowOpacity: 0,
          },
          headerTitleStyle: {
            fontWeight: '800',
            fontSize: 20,
          },
          headerRight: () => languageHeaderButton,

          tabBarStyle: {
            backgroundColor: '#FFFFFF',
            height: 60 + insets.bottom,
            paddingBottom: insets.bottom,
            borderTopWidth: 0,
            elevation: 20,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: -4 },
            shadowOpacity: 0.05,
            shadowRadius: 10,
          },

          tabBarActiveTintColor: '#2196F3',
          tabBarInactiveTintColor: '#94A3B8',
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
            tabBarLabel: t('nav_home'),
            title: t('nav_home'),
            tabBarIcon: ({ color }) => (
              <HomeIcon size={26} />
            ),
          }}
        />

        <Tab.Screen
          name="Profile"
          component={OwnerProfileStack}
          options={{
            headerShown: false,
            tabBarLabel: t('nav_profile'),
            title: t('nav_profile'),
            tabBarIcon: ({ color, fontSize = 20 }) => (
              <ProfileIcon size={26} />
            ),
          }}
        />
      </Tab.Navigator>
      <LanguageModal />
    </>
  );
}
