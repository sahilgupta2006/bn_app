import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Translation resources
import en from './translations/en.json';
import hi from './translations/hi.json';
import mr from './translations/mr.json';
import gu from './translations/gu.json';
import te from './translations/te.json';
import kn from './translations/kn.json';
import hr from './translations/hr.json';

const LANGUAGE_KEY = '@app_language';

const resources = {
  en:   { translation: en.translation },
  hi:   { translation: hi.translation },
  mr:   { translation: mr.translation },
  gu:   { translation: gu.translation },
  te:   { translation: te.translation },
  kn:   { translation: kn.translation },
  hr:   { translation: hr.translation },
};

// Language display names (shown in their own script + English)
export const LANGUAGES = [
  { code: 'en',   label: 'English',              nativeLabel: 'English' },
  { code: 'hi',   label: 'Hindi',                nativeLabel: 'हिन्दी' },
  { code: 'mr',   label: 'Marathi',              nativeLabel: 'मराठी' },
  { code: 'gu',   label: 'Gujarati',             nativeLabel: 'ગુજરાતી' },
  { code: 'te',   label: 'Telugu',               nativeLabel: 'తెలుగు' },
  { code: 'kn',   label: 'Kannada',              nativeLabel: 'ಕನ್ನಡ' },
  { code: 'hr',   label: 'Haryanvi',             nativeLabel: 'हरियाणवी' },
];

// Load saved language preference
const loadSavedLanguage = async () => {
  try {
    const savedLang = await AsyncStorage.getItem(LANGUAGE_KEY);
    if (savedLang && resources[savedLang]) {
      await i18n.changeLanguage(savedLang);
    }
  } catch (e) {
    console.warn('Failed to load saved language:', e);
  }
};

// Save language preference
export const saveLanguage = async (langCode) => {
  try {
    await AsyncStorage.setItem(LANGUAGE_KEY, langCode);
  } catch (e) {
    console.warn('Failed to save language:', e);
  }
};

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: 'en',
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    },
    react: {
      useSuspense: false,
    },
  });

// Load persisted language on startup
loadSavedLanguage();

export default i18n;
