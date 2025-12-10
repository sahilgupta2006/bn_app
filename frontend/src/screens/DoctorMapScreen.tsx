import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useLanguage } from '../context/LanguageContext';

const DoctorMapScreen = () => {
  const { translate } = useLanguage();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        {translate('doctors_nearby') || 'Doctors nearby'}
      </Text>
      <Text style={styles.subtitle}>
        {/* Placeholder while Maps is being wired up */}
        {translate('map_placeholder') ||
          'Map view prototype placeholder. Doctor locations will appear here.'}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    backgroundColor: '#f5f6fa',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    color: '#555',
  },
});

export default DoctorMapScreen;
