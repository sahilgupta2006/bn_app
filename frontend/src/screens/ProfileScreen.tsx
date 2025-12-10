import React from 'react';
import { ScrollView, View, Text, StyleSheet, useColorScheme } from 'react-native';
import { useLanguage } from '../context/LanguageContext';

const DUMMY_OWNER_ID = '28871288-6d81-4cdc-b562-fde1b0f82879'; // same as feeding screen prototype

const ProfileScreen = () => {
  const { translate, locale } = useLanguage();
  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === 'dark';

  // Dummy data for prototype – replace with backend later
  const ownerName = 'Ravi Kumar';
  const phoneNumber = '+91 98765 43210';
  const village = 'Belagavi, Karnataka';
  const herdSize = 10;
  const inMilk = 7;
  const dryCattle = 3;
  const avgMilkPerDay = 42; // litres

  const textColor = isDarkMode ? '#e5e7eb' : '#111827';
  const subTextColor = isDarkMode ? '#9ca3af' : '#6b7280';
  const borderColor = isDarkMode ? '#1f2937' : '#e5e7eb';

  const languageLabel =
    locale === 'en'
      ? translate('english') || 'English'
      : locale === 'hi'
      ? translate('hindi') || 'Hindi'
      : translate('kannada') || 'Kannada';

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.contentContainer}
    >
      {/* Owner basic info */}
      <View style={[styles.card, isDarkMode && styles.cardDark]}>
        <Text style={[styles.cardTitle, { color: textColor }]}>
          {translate('profile_title') || 'Farmer profile'}
        </Text>
        <Text style={[styles.cardSubtitle, { color: subTextColor }]}>
          {translate('profile_subtitle') || 'Basic account details'}
        </Text>

        <View style={[styles.separator, { borderBottomColor: borderColor }]} />

        <View style={styles.row}>
          <Text style={[styles.label, { color: subTextColor }]}>
            {translate('farmer_name') || 'Farmer name'}
          </Text>
          <Text style={[styles.value, { color: textColor }]}>{ownerName}</Text>
        </View>

        <View style={styles.row}>
          <Text style={[styles.label, { color: subTextColor }]}>
            {translate('phone_number') || 'Phone number'}
          </Text>
          <Text style={[styles.value, { color: textColor }]}>{phoneNumber}</Text>
        </View>

        <View style={styles.row}>
          <Text style={[styles.label, { color: subTextColor }]}>
            {translate('village') || 'Village'}
          </Text>
          <Text style={[styles.value, { color: textColor }]}>{village}</Text>
        </View>

        <View style={styles.row}>
          <Text style={[styles.label, { color: subTextColor }]}>
            {translate('current_language') || 'App language'}
          </Text>
          <Text style={[styles.value, { color: textColor }]}>{languageLabel}</Text>
        </View>

        <View style={styles.row}>
          <Text style={[styles.label, { color: subTextColor }]}>
            {translate('owner_id') || 'Owner ID'}
          </Text>
          <Text
            style={[styles.valueMono, { color: textColor }]}
            numberOfLines={1}
            ellipsizeMode="middle"
          >
            {DUMMY_OWNER_ID}
          </Text>
        </View>
      </View>

      {/* Herd summary card */}
      <View style={[styles.card, isDarkMode && styles.cardDark]}>
        <Text style={[styles.cardTitle, { color: textColor }]}>
          {translate('herd_summary') || 'Herd summary'}
        </Text>
        <Text style={[styles.cardSubtitle, { color: subTextColor }]}>
          {translate('herd_subtitle') || 'Quick overview of your cattle'}
        </Text>

        <View style={[styles.separator, { borderBottomColor: borderColor }]} />

        <View style={styles.statsRow}>
          <View style={styles.statBlock}>
            <Text style={[styles.statLabel, { color: subTextColor }]}>
              {translate('total_cattle') || 'Total cattle'}
            </Text>
            <Text style={[styles.statValue, { color: textColor }]}>
              {herdSize}
            </Text>
          </View>
          <View style={styles.statBlock}>
            <Text style={[styles.statLabel, { color: subTextColor }]}>
              {translate('in_milk') || 'In milk'}
            </Text>
            <Text style={[styles.statValue, { color: textColor }]}>
              {inMilk}
            </Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBlock}>
            <Text style={[styles.statLabel, { color: subTextColor }]}>
              {translate('dry_cattle') || 'Dry cattle'}
            </Text>
            <Text style={[styles.statValue, { color: textColor }]}>
              {dryCattle}
            </Text>
          </View>
          <View style={styles.statBlock}>
            <Text style={[styles.statLabel, { color: subTextColor }]}>
              {translate('avg_milk_output') || 'Avg milk / day'}
            </Text>
            <Text style={[styles.statValue, { color: textColor }]}>
              {avgMilkPerDay}
              <Text style={[styles.statUnit, { color: subTextColor }]}> L</Text>
            </Text>
          </View>
        </View>
      </View>

      {/* Placeholder for future settings */}
      <View style={[styles.card, isDarkMode && styles.cardDark]}>
        <Text style={[styles.cardTitle, { color: textColor }]}>
          {translate('profile_settings') || 'Account & settings'}
        </Text>
        <Text style={[styles.cardSubtitle, { color: subTextColor }]}>
          {translate('profile_settings_hint') ||
            'Edit details, language and app preferences in future versions.'}
        </Text>

        <View style={[styles.infoPill, { backgroundColor: isDarkMode ? '#1f2937' : '#eef2ff' }]}>
          <Text style={[styles.infoPillText, { color: subTextColor }]}>
            {translate('profile_placeholder') ||
              'This is a prototype. Profile editing will be added later.'}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 24,
    alignItems: 'stretch',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
    alignSelf: 'stretch',
  },
  cardDark: {
    backgroundColor: '#111827',
    shadowOpacity: 0.2,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 2,
  },
  cardSubtitle: {
    fontSize: 12,
    marginBottom: 8,
  },
  separator: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    marginVertical: 8,
  },
  row: {
    marginBottom: 8,
  },
  label: {
    fontSize: 12,
    marginBottom: 2,
  },
  value: {
    fontSize: 14,
    fontWeight: '500',
  },
  valueMono: {
    fontSize: 12,
    fontFamily: Platform.select({
      ios: 'Menlo',
      android: 'monospace',
      default: 'monospace',
    }),
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  statBlock: {
    flex: 1,
    paddingVertical: 8,
    paddingRight: 8,
  },
  statLabel: {
    fontSize: 12,
    marginBottom: 2,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '600',
  },
  statUnit: {
    fontSize: 12,
    marginLeft: 2,
  },
  infoPill: {
    marginTop: 12,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  infoPillText: {
    fontSize: 12,
  },
});

export default ProfileScreen;
