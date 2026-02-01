
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useLanguage } from '../context/LanguageContext';
import { colors } from '../theme/colors';
import { theme } from '../theme/theme';
import FadeInView from './animations/FadeInView';

const LanguageSelector = () => {
  const { locale, setLocale, translate } = useLanguage();

  return (
    <FadeInView>
    <View style={styles.container}>
      <Text style={[styles.label, theme.fonts.titleMedium]}>{translate('select_language')}:</Text>
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.button, locale === 'en' && styles.selectedButton]}
          onPress={() => setLocale('en')}
        >
          <Text style={[styles.buttonText, locale === 'en' && styles.selectedButtonText]}>
            {translate('english')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.button, locale === 'hi' && styles.selectedButton]}
          onPress={() => setLocale('hi')}
        >
          <Text style={[styles.buttonText, locale === 'hi' && styles.selectedButtonText]}>
            {translate('hindi')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.button, locale === 'kn' && styles.selectedButton]}
          onPress={() => setLocale('kn')}
        >
          <Text style={[styles.buttonText, locale === 'kn' && styles.selectedButtonText]}>
            {translate('kannada')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
    </FadeInView>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    alignItems: 'center',
    backgroundColor: colors.surfaceVariant, // Changed from f0f0f0
    borderRadius: theme.roundness,
    marginVertical: 10,
  },
  label: {
    marginBottom: 10,
    color: colors.textPrimary,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    gap: 10,
  },
  button: {
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: theme.roundness,
    backgroundColor: colors.surface, // Changed from ccc
    borderWidth: 1,
    borderColor: colors.border,
  },
  selectedButton: {
    backgroundColor: colors.primary, // Changed from 007bff
    borderColor: colors.primary,
  },
  buttonText: {
    color: colors.textPrimary, // Changed from 333
    fontSize: 16,
    fontWeight: "500"
  },
  selectedButtonText: {
    color: colors.white,
    fontWeight: "bold"
  },
});

export default LanguageSelector;
