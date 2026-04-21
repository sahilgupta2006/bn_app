import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  ScrollView,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { LANGUAGES, saveLanguage } from '../i18n';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const LanguageSelectorModal = ({ visible, onClose }) => {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.language;

  const handleSelect = async (code) => {
    await i18n.changeLanguage(code);
    await saveLanguage(code);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <View style={styles.sheet}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>{t('select_language')}</Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Icon name="close" size={24} color="#333" />
            </TouchableOpacity>
          </View>

          {/* Divider */}
          <View style={styles.divider} />

          {/* Language list */}
          <ScrollView
            style={styles.list}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            {LANGUAGES.map((lang) => {
              const isSelected = currentLang === lang.code;
              return (
                <TouchableOpacity
                  key={lang.code}
                  style={[styles.langRow, isSelected && styles.langRowSelected]}
                  onPress={() => handleSelect(lang.code)}
                  activeOpacity={0.7}
                >
                  <View style={styles.langTextContainer}>
                    <Text style={[styles.nativeLabel, isSelected && styles.labelSelected]}>
                      {lang.nativeLabel}
                    </Text>
                    <Text style={[styles.englishLabel, isSelected && styles.sublabelSelected]}>
                      {lang.label}
                    </Text>
                  </View>
                  {isSelected && (
                    <Icon name="check-circle" size={22} color="#2E7D32" />
                  )}
                </TouchableOpacity>
              );
            })}
            <View style={{ height: 20 }} />
          </ScrollView>
        </View>
      </TouchableOpacity>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: SCREEN_HEIGHT * 0.7,
    paddingTop: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  divider: {
    height: 1,
    backgroundColor: '#e0e0e0',
  },
  list: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  langRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginVertical: 3,
  },
  langRowSelected: {
    backgroundColor: '#E8F5E9',
  },
  langTextContainer: {
    flex: 1,
  },
  nativeLabel: {
    fontSize: 17,
    fontWeight: '600',
    color: '#222',
  },
  englishLabel: {
    fontSize: 13,
    color: '#777',
    marginTop: 2,
  },
  labelSelected: {
    color: '#2E7D32',
  },
  sublabelSelected: {
    color: '#4CAF50',
  },
});

export default LanguageSelectorModal;
