import React, { useState, useCallback } from 'react';
import { TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import LanguageSelectorModal from '../components/LanguageSelectorModal';

/**
 * Custom hook that provides everything needed to add the language
 * selector globe icon + modal to any navigation stack.
 *
 * Usage in a stack navigator:
 *
 *   const { LanguageModal, languageHeaderButton } = useLanguageModal();
 *
 *   <Stack.Navigator screenOptions={{ headerRight: () => languageHeaderButton }}>
 *     ...
 *   </Stack.Navigator>
 *   <LanguageModal />
 */
export default function useLanguageModal() {
  const [visible, setVisible] = useState(false);

  const open = useCallback(() => setVisible(true), []);
  const close = useCallback(() => setVisible(false), []);

  const languageHeaderButton = (
    <TouchableOpacity
      onPress={open}
      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      style={{ marginRight: 14 }}
    >
      <Icon name="translate" size={24} color="#fff" />
    </TouchableOpacity>
  );

  const LanguageModal = () => (
    <LanguageSelectorModal visible={visible} onClose={close} />
  );

  return { visible, open, close, LanguageModal, languageHeaderButton };
}
