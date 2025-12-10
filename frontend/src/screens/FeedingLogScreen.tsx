import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Alert,
  ScrollView,
  useColorScheme,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useLanguage } from '../context/LanguageContext';
import axios from 'axios';

// Dummy IDs for prototype
const DUMMY_CATTLE_ID = 'e9227249-c248-41c1-a524-d9a428181e87';
const DUMMY_OWNER_ID = '28871288-6d81-4cdc-b562-fde1b0f82879';
const API_BASE_URL =
  Platform.OS === 'ios'
    ? 'http://10.173.186.24:3000'
    : 'http://10.173.186.24:3000';

const TOTAL_CATTLE = 10;

const FeedingLogScreen = () => {
  const { translate } = useLanguage();
  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === 'dark';

  // ✅ Dark mode safe colors
  const placeholderColor = isDarkMode ? '#a0a0a0' : '#777777';
  const inputBackground = isDarkMode ? '#1f2933' : '#ffffff';
  const inputTextColor = isDarkMode ? '#f9fafb' : '#111827';
  const inputBorderColor = isDarkMode ? '#4b5563' : '#ccc';

  const [logDate, setLogDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [slot, setSlot] = useState<'MORNING' | 'EVENING'>('MORNING');

  const [applyToAll, setApplyToAll] = useState(true);
  const [selectedCattleIndex, setSelectedCattleIndex] = useState<number>(0);

  const [dryFodder, setDryFodder] = useState('');
  const [greenFodder, setGreenFodder] = useState('');
  const [concentrates, setConcentrates] = useState('');

  const onDateChange = (_event: any, selectedDate?: Date) => {
    const currentDate = selectedDate || logDate;
    setShowDatePicker(Platform.OS === 'ios');
    setLogDate(currentDate);
  };

  const handleSubmit = async () => {
    if (!DUMMY_CATTLE_ID || !DUMMY_OWNER_ID) {
      Alert.alert('Error', 'Missing dummy IDs');
      return;
    }

    if (!dryFodder && !greenFodder && !concentrates) {
      Alert.alert(
        translate('error') || 'Error',
        translate('enter_some_feed') || 'Please enter at least one feed value.'
      );
      return;
    }

    try {
      const response = await axios.post(`${API_BASE_URL}/api/feeding`, {
        cattle_id: DUMMY_CATTLE_ID,
        log_date: logDate.toISOString().split('T')[0],
        slot,
        dry_fodder_kg: dryFodder ? parseFloat(dryFodder) : null,
        green_fodder_kg: greenFodder ? parseFloat(greenFodder) : null,
        concentrates_g: concentrates ? parseInt(concentrates, 10) : null,
      });

      if (response.status === 201) {
        Alert.alert(
          translate('success') || 'Success',
          applyToAll
            ? translate('feed_recorded_all') || 'Feed recorded for all cattle.'
            : translate('feed_recorded') || 'Feed recorded.'
        );
        setDryFodder('');
        setGreenFodder('');
        setConcentrates('');
      }
    } catch (error: any) {
      console.error('Feeding log error:', error?.response?.data || error?.message);
      Alert.alert(
        translate('error') || 'Error',
        translate('error_logging_feed') || 'Could not log feed.'
      );
    }
  };

  const cattleLabels = Array.from({ length: TOTAL_CATTLE }).map(
    (_, idx) => `#${idx + 1}`
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{translate('log_feeding')}</Text>

      {/* Date Picker */}
      <TouchableOpacity
        onPress={() => setShowDatePicker(true)}
        style={styles.datePickerButton}
      >
        <Text style={styles.datePickerButtonText}>
          {translate('select_date')}: {logDate.toDateString()}
        </Text>
      </TouchableOpacity>

      {showDatePicker && (
        <DateTimePicker
          value={logDate}
          mode="date"
          display="default"
          onChange={onDateChange}
        />
      )}

      {/* Slot Selection */}
      <View style={styles.slotContainer}>
        <TouchableOpacity
          style={[styles.slotButton, slot === 'MORNING' && styles.selectedSlot]}
          onPress={() => setSlot('MORNING')}
        >
          <Text style={[styles.slotButtonText, slot === 'MORNING' && styles.selectedSlotText]}>
            {translate('morning')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.slotButton, slot === 'EVENING' && styles.selectedSlot]}
          onPress={() => setSlot('EVENING')}
        >
          <Text style={[styles.slotButtonText, slot === 'EVENING' && styles.selectedSlotText]}>
            {translate('evening')}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Apply options */}
      <View style={styles.applyContainer}>
        <TouchableOpacity
          style={[styles.applyOption, applyToAll && styles.applyOptionSelected]}
          onPress={() => setApplyToAll(true)}
        >
          <Text style={[styles.applyOptionText, applyToAll && styles.applyOptionTextSelected]}>
            {translate('apply_all_cattle')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.applyOption, !applyToAll && styles.applyOptionSelected]}
          onPress={() => setApplyToAll(false)}
        >
          <Text style={[styles.applyOptionText, !applyToAll && styles.applyOptionTextSelected]}>
            {translate('apply_single_cattle')}
          </Text>
        </TouchableOpacity>
      </View>

      {!applyToAll && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {cattleLabels.map((label, idx) => {
            const selected = idx === selectedCattleIndex;
            return (
              <TouchableOpacity
                key={idx}
                style={[styles.cattleChip, selected && styles.cattleChipSelected]}
                onPress={() => setSelectedCattleIndex(idx)}
              >
                <Text style={[styles.cattleChipText, selected && styles.cattleChipTextSelected]}>
                  {translate('cattle_label')} {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      {/* ✅ FIXED Text Inputs (visible in dark + light mode) */}
      <TextInput
        style={[styles.input, { backgroundColor: inputBackground, color: inputTextColor, borderColor: inputBorderColor }]}
        placeholder={translate('dry_fodder')}
        placeholderTextColor={placeholderColor}
        keyboardType="numeric"
        value={dryFodder}
        onChangeText={setDryFodder}
      />

      <TextInput
        style={[styles.input, { backgroundColor: inputBackground, color: inputTextColor, borderColor: inputBorderColor }]}
        placeholder={translate('green_fodder')}
        placeholderTextColor={placeholderColor}
        keyboardType="numeric"
        value={greenFodder}
        onChangeText={setGreenFodder}
      />

      <TextInput
        style={[styles.input, { backgroundColor: inputBackground, color: inputTextColor, borderColor: inputBorderColor }]}
        placeholder={translate('concentrates')}
        placeholderTextColor={placeholderColor}
        keyboardType="numeric"
        value={concentrates}
        onChangeText={setConcentrates}
      />

      <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
        <Text style={styles.submitButtonText}>{translate('submit')}</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { width: '100%', alignItems: 'center' },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 16, alignSelf: 'flex-start' },
  datePickerButton: { backgroundColor: '#e0e0e0', padding: 10, borderRadius: 8, marginBottom: 16, alignSelf: 'stretch' },
  datePickerButtonText: { fontSize: 14 },

  slotContainer: { flexDirection: 'row', marginBottom: 16, alignSelf: 'stretch' },
  slotButton: { flex: 1, paddingVertical: 10, borderRadius: 8, marginHorizontal: 4, backgroundColor: '#ccc', alignItems: 'center' },
  selectedSlot: { backgroundColor: '#007bff' },
  slotButtonText: { color: '#333' },
  selectedSlotText: { color: '#fff', fontWeight: '600' },

  applyContainer: { flexDirection: 'row', marginBottom: 12 },
  applyOption: { flex: 1, padding: 10, borderRadius: 8, borderWidth: 1, borderColor: '#ccc', marginHorizontal: 4 },
  applyOptionSelected: { borderColor: '#007bff', backgroundColor: '#eef4ff' },
  applyOptionText: { fontSize: 12, textAlign: 'center' },
  applyOptionTextSelected: { color: '#007bff', fontWeight: '600' },

  cattleChip: { padding: 8, borderRadius: 16, borderWidth: 1, borderColor: '#ccc', marginRight: 8 },
  cattleChipSelected: { borderColor: '#007bff', backgroundColor: '#eef4ff' },
  cattleChipText: { fontSize: 12 },
  cattleChipTextSelected: { color: '#007bff', fontWeight: '600' },

  input: { width: '100%', padding: 10, borderWidth: 1, borderRadius: 8, marginBottom: 8 },
  submitButton: { width: '100%', backgroundColor: '#28a745', padding: 14, borderRadius: 8, marginTop: 12 },
  submitButtonText: { color: '#fff', fontSize: 16, fontWeight: '700', textAlign: 'center' },
});

export default FeedingLogScreen;
