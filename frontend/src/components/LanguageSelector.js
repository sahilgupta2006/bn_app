import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useLanguage } from '../context/LanguageContext';

const LanguageSelector = () => {
  const { locale, setLocale, translate } = useLanguage();

  return (
    <View style={styles.container}>
      <AppText style={styles.label}>{translate('select_language')}:</AppText>
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.button, locale === 'en' && styles.selectedButton]}
          onPress={() => setLocale('en')}
        >
          <AppText style={[styles.buttonText, locale === 'en' && styles.selectedButtonText]}>
            {translate('english')}
          </AppText>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.button, locale === 'hi' && styles.selectedButton]}
          onPress={() => setLocale('hi')}
        >
          <AppText style={[styles.buttonText, locale === 'hi' && styles.selectedButtonText]}>
            {translate('hindi')}
          </AppText>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.button, locale === 'kn' && styles.selectedButton]}
          onPress={() => setLocale('kn')}
        >
          <AppText style={[styles.buttonText, locale === 'kn' && styles.selectedButtonText]}>
            {translate('kannada')}
          </AppText>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
  },
  label: {
    fontSize: 18,
    marginBottom: 10,
    fontWeight: 'bold',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
  },
  button: {
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 5,
    backgroundColor: '#ccc',
  },
  selectedButton: {
    backgroundColor: '#007bff',
  },
  buttonText: {
    color: '#333',
    fontSize: 16,
  },
  selectedButtonText: {
    color: '#fff',
  },
});

export default LanguageSelector;
