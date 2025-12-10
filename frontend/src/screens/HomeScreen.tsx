import React, { useState } from 'react';
import {
  ScrollView,
  View,
  Text,
  StyleSheet,
  useColorScheme,
  Dimensions,
} from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { useLanguage } from '../context/LanguageContext';
import FeedingLogScreen from './FeedingLogScreen';

type Slot = 'MORNING' | 'EVENING';

const screenWidth = Dimensions.get('window').width;
// 16 (screen padding left) + 16 (screen padding right) +
// 16 (card padding left) + 16 (card padding right) = 64
const chartWidth = screenWidth - 64;

const HomeScreen = () => {
  const { translate } = useLanguage();
  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === 'dark';

  const [selectedSlot, setSelectedSlot] = useState<Slot>('MORNING');

  // Dummy data for prototype – 7 days
  const labels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  const morningFeeding = [12, 10, 11, 13, 9, 8, 10]; // kg
  const morningMilk = [18, 17, 19, 18, 16, 15, 17];  // litres

  const eveningFeeding = [8, 9, 7, 8, 9, 6, 7];
  const eveningMilk = [14, 13, 15, 14, 12, 11, 13];

  const feedingData = selectedSlot === 'MORNING' ? morningFeeding : eveningFeeding;
  const milkData = selectedSlot === 'MORNING' ? morningMilk : eveningMilk;

  const chartBgFrom = isDarkMode ? '#111827' : '#f4f7ff';
  const chartBgTo = isDarkMode ? '#020617' : '#e5edff';
  const textColor = isDarkMode ? '#e5e7eb' : '#111827';
  const subTextColor = isDarkMode ? '#9ca3af' : '#6b7280';

  const feedingColor = 'rgba(74,125,255,1)';   // blue
  const milkColor = 'rgba(16,185,129,1)';      // green

  const chartConfig = {
    backgroundGradientFrom: chartBgFrom,
    backgroundGradientTo: chartBgTo,
    decimalPlaces: 1,
    color: (opacity = 1) =>
      isDarkMode
        ? `rgba(249,250,251,${opacity})`
        : `rgba(15,23,42,${opacity})`,
    labelColor: (opacity = 1) =>
      isDarkMode
        ? `rgba(229,231,235,${opacity})`
        : `rgba(55,65,81,${opacity})`,
    propsForDots: {
      r: '4',
      strokeWidth: '2',
      stroke: '#ffffff',
    },
    propsForBackgroundLines: {
      strokeDasharray: '3,5',
      stroke: isDarkMode ? '#374151' : '#cbd5f5',
      strokeWidth: 1,
    },
  };

  const data = {
    labels,
    datasets: [
      {
        data: feedingData,
        color: (opacity = 1) => `rgba(74,125,255,${opacity})`, // feeding line
        strokeWidth: 2,
      },
      {
        data: milkData,
        color: (opacity = 1) => `rgba(16,185,129,${opacity})`, // milk line
        strokeWidth: 2,
      },
    ],
    legend: [
      translate('feeding') || 'Feeding (kg)',
      translate('milk_output') || 'Milk (L)',
    ],
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.contentContainer}
    >
      {/* Trend / Line Chart Card */}
      <View style={[styles.card, isDarkMode && styles.cardDark]}>
        <View style={styles.cardHeaderRow}>
          <View style={styles.cardHeaderTextBlock}>
            <Text style={[styles.cardTitle, { color: textColor }]}>
              {translate('feeding_trend') ||
                'Feeding & milk trend (last 7 days)'}
            </Text>
            <Text style={[styles.cardSubtitle, { color: subTextColor }]}>
              {selectedSlot === 'MORNING'
                ? translate('morning') || 'Morning'
                : translate('evening') || 'Evening'}
            </Text>
          </View>

          {/* Morning / Evening toggle */}
          <View style={styles.slotToggleContainer}>
            <Text style={[styles.slotToggleLabel, { color: subTextColor }]}>
              {translate('select_slot') || 'Slot'}
            </Text>
            <View style={styles.slotToggleButtons}>
              <TogglePill
                label={translate('morning') || 'Morning'}
                active={selectedSlot === 'MORNING'}
                onPress={() => setSelectedSlot('MORNING')}
              />
              <TogglePill
                label={translate('evening') || 'Evening'}
                active={selectedSlot === 'EVENING'}
                onPress={() => setSelectedSlot('EVENING')}
              />
            </View>
          </View>
        </View>

        {/* Legend row */}
        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: feedingColor }]} />
            <Text style={[styles.legendText, { color: subTextColor }]}>
              {translate('feeding') || 'Feeding (kg)'}
            </Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: milkColor }]} />
            <Text style={[styles.legendText, { color: subTextColor }]}>
              {translate('milk_output') || 'Milk (L)'}
            </Text>
          </View>
        </View>

        {/* Line chart */}
        <LineChart
          data={data}
          width={chartWidth}
          height={220}
          chartConfig={chartConfig}
          bezier
          withShadow={false}
          style={styles.chart}
        />
      </View>

      {/* Feeding Form Section */}
      <View style={[styles.card, isDarkMode && styles.cardDark]}>
        <FeedingLogScreen />
      </View>
    </ScrollView>
  );
};

type TogglePillProps = {
  label: string;
  active: boolean;
  onPress: () => void;
};

const TogglePill: React.FC<TogglePillProps> = ({ label, active, onPress }) => {
  return (
    <Text
      onPress={onPress}
      style={[
        styles.slotToggleText,
        active && styles.slotToggleTextActive,
      ]}
    >
      {label}
    </Text>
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
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
    flexWrap: 'wrap',
  },
  cardHeaderTextBlock: {
    flexShrink: 1,
    paddingRight: 8,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 2,
  },
  cardSubtitle: {
    fontSize: 12,
  },
  slotToggleContainer: {
    alignItems: 'flex-end',
    marginTop: 4,
  },
  slotToggleLabel: {
    fontSize: 11,
    marginBottom: 2,
  },
  slotToggleButtons: {
    flexDirection: 'row',
    backgroundColor: '#e5e7eb',
    borderRadius: 999,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  slotToggleText: {
    fontSize: 11,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    color: '#4b5563',
  },
  slotToggleTextActive: {
    backgroundColor: '#2563eb',
    color: '#ffffff',
    fontWeight: '600',
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 6,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 6,
  },
  legendText: {
    fontSize: 11,
  },
  chart: {
    marginTop: 4,
    borderRadius: 12,
  },
});

export default HomeScreen;
