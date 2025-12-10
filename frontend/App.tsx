/**
 * BigNano App
 */

import React, { useState } from 'react';
import {
  StatusBar,
  StyleSheet,
  useColorScheme,
  View,
  Text,
  TouchableOpacity,
  Modal,
  Pressable,
} from 'react-native';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import Icon from 'react-native-vector-icons/Ionicons';

import { LanguageProvider, useLanguage } from './src/context/LanguageContext';
import LanguageSelector from './src/components/LanguageSelector';
import HomeScreen from './src/screens/HomeScreen';
import DoctorMapScreen from './src/screens/DoctorMapScreen';
import ProfileScreen from './src/screens/ProfileScreen';

type ScreenKey = 'home' | 'doctorMap' | 'profile';

function App() {
  const isDarkMode = useColorScheme() === 'dark';

  return (
    <SafeAreaProvider>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      <LanguageProvider>
        <AppContent />
      </LanguageProvider>
    </SafeAreaProvider>
  );
}

function AppContent() {
  const safeAreaInsets = useSafeAreaInsets();
  const { translate } = useLanguage();
  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === 'dark';

  const [activeScreen, setActiveScreen] = useState<ScreenKey>('home');
  const [languageModalVisible, setLanguageModalVisible] = useState(false);

  const renderScreen = () => {
    switch (activeScreen) {
      case 'home':
        return <HomeScreen />;
      case 'doctorMap':
        return <DoctorMapScreen />;
      case 'profile':
        return <ProfileScreen />;
      default:
        return <HomeScreen />;
    }
  };

  return (
    <View
      style={[
        styles.root,
        { paddingTop: safeAreaInsets.top },
        isDarkMode && styles.rootDark,
      ]}
    >
      {/* Top Navbar */}
      <View style={[styles.topBar, isDarkMode && styles.topBarDark]}>
        <Text style={[styles.appTitle, isDarkMode && styles.appTitleDark]}>
          BigNano
        </Text>

        <TouchableOpacity
          style={styles.languageButton}
          onPress={() => setLanguageModalVisible(true)}
        >
          <Icon
            name="language-outline"
            size={20}
            color={isDarkMode ? '#e5e7eb' : '#111827'}
          />
          <Text
            style={[
              styles.languageButtonText,
              { color: isDarkMode ? '#e5e7eb' : '#111827' },
            ]}
          >
            {translate('language') || 'Language'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Main content */}
      <View style={styles.contentArea}>{renderScreen()}</View>

      {/* Bottom Tab Navbar with vector icons */}
      <View style={[styles.bottomNav, isDarkMode && styles.bottomNavDark]}>
        <NavItem
          icon="home-outline"
          activeIcon="home"
          label={translate('home') || 'Home'}
          active={activeScreen === 'home'}
          onPress={() => setActiveScreen('home')}
          isDarkMode={isDarkMode}
        />
        <NavItem
          icon="map-outline"
          activeIcon="map"
          label={translate('map') || 'Map'}
          active={activeScreen === 'doctorMap'}
          onPress={() => setActiveScreen('doctorMap')}
          isDarkMode={isDarkMode}
        />
        <NavItem
          icon="person-outline"
          activeIcon="person"
          label={translate('profile') || 'Profile'}
          active={activeScreen === 'profile'}
          onPress={() => setActiveScreen('profile')}
          isDarkMode={isDarkMode}
        />
      </View>

      {/* Language selection modal */}
      <Modal
        visible={languageModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLanguageModalVisible(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setLanguageModalVisible(false)}
        >
          <Pressable
            style={[styles.modalCard, isDarkMode && styles.modalCardDark]}
          >
            <View style={styles.modalHeaderRow}>
              <Text
                style={[
                  styles.modalTitle,
                  { color: isDarkMode ? '#e5e7eb' : '#111827' },
                ]}
              >
                {translate('select_language') || 'Select Language'}
              </Text>
              <TouchableOpacity
                onPress={() => setLanguageModalVisible(false)}
              >
                <Icon
                  name="close-outline"
                  size={22}
                  color={isDarkMode ? '#e5e7eb' : '#111827'}
                />
              </TouchableOpacity>
            </View>
            <LanguageSelector />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

type NavItemProps = {
  icon: string;
  activeIcon: string;
  label: string;
  active: boolean;
  onPress: () => void;
  isDarkMode: boolean;
};

const NavItem: React.FC<NavItemProps> = ({
  icon,
  activeIcon,
  label,
  active,
  onPress,
  isDarkMode,
}) => {
  const activeColor = '#2563eb';
  const inactiveColor = isDarkMode ? '#9ca3af' : '#6b7280';

  return (
    <TouchableOpacity style={styles.navItem} onPress={onPress}>
      <Icon
        name={active ? activeIcon : icon}
        size={24}
        color={active ? activeColor : inactiveColor}
      />
      <Text
        style={[
          styles.navLabel,
          { color: active ? activeColor : inactiveColor },
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  rootDark: {
    backgroundColor: '#020617',
  },
  topBar: {
    height: 52,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e5e7eb',
    backgroundColor: '#ffffff',
  },
  topBarDark: {
    backgroundColor: '#020617',
    borderBottomColor: '#1f2937',
  },
  appTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  appTitleDark: {
    color: '#f9fafb',
  },
  languageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  languageButtonText: {
    fontSize: 13,
    marginLeft: 4,
  },
  contentArea: {
    flex: 1,
  },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    backgroundColor: '#ffffff',
  },
  bottomNavDark: {
    backgroundColor: '#020617',
    borderTopColor: '#1f2937',
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  navLabel: {
    fontSize: 11,
    marginTop: 2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    padding: 16,
  },
  modalCardDark: {
    backgroundColor: '#020617',
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
});

export default App;
