import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Translation resources
import en from './translations/en.json';
import hi from './translations/hi.json';
import kn from './translations/kn.json';
import gu from './translations/gu.json';
import ta from './translations/ta.json';
import te from './translations/te.json';
import ml from './translations/ml.json';
import mr from './translations/mr.json';
import bn from './translations/bn.json';
import as_ from './translations/as.json';
import mni from './translations/mni.json';
import mi from './translations/mi.json';
import nag from './translations/nag.json';
import ks from './translations/ks.json';
import bodo from './translations/bodo.json';
import ne from './translations/ne.json';
import sit from './translations/sit.json';
import pa from './translations/pa.json';
import or from './translations/or.json';
import gom from './translations/gom.json';
import sa from './translations/sa.json';
import mai from './translations/mai.json';

const LANGUAGE_KEY = '@app_language';

const resources = {
  en:   { translation: en.translation },
  hi:   { translation: hi.translation },
  kn:   { translation: kn.translation },
  gu:   { translation: gu.translation },
  ta:   { translation: ta.translation },
  te:   { translation: te.translation },
  ml:   { translation: ml.translation },
  mr:   { translation: mr.translation },
  bn:   { translation: bn.translation },
  as:   { translation: as_.translation },
  mni:  { translation: mni.translation },
  mi:   { translation: mi.translation },
  nag:  { translation: nag.translation },
  ks:   { translation: ks.translation },
  bodo: { translation: bodo.translation },
  ne:   { translation: ne.translation },
  sit:  { translation: sit.translation },
  pa:   { translation: pa.translation },
  or:   { translation: or.translation },
  gom:  { translation: gom.translation },
  sa:   { translation: sa.translation },
  mai:  { translation: mai.translation },
};

// Language display names (shown in their own script + English)
export const LANGUAGES = [
  { code: 'en',   label: 'English',              nativeLabel: 'English' },
  { code: 'hi',   label: 'Hindi',                nativeLabel: 'हिन्दी' },
  { code: 'gu',   label: 'Gujarati',             nativeLabel: 'ગુજરાતી' },
  { code: 'kn',   label: 'Kannada',              nativeLabel: 'ಕನ್ನಡ' },
  { code: 'ta',   label: 'Tamil',                nativeLabel: 'தமிழ்' },
  { code: 'te',   label: 'Telugu',               nativeLabel: 'తెలుగు' },
  { code: 'ml',   label: 'Malayalam',             nativeLabel: 'മലയാളം' },
  { code: 'mr',   label: 'Marathi',              nativeLabel: 'मराठी' },
  { code: 'bn',   label: 'Bengali',              nativeLabel: 'বাংলা' },
  { code: 'as',   label: 'Assamese',             nativeLabel: 'অসমীया' },
  { code: 'mni',  label: 'Manipuri',             nativeLabel: 'ꯃꯅꯤꯄꯨꯔꯤ' },
  { code: 'mi',   label: 'Mizo',                 nativeLabel: 'Mizo ṭawng' },
  { code: 'nag',  label: 'Nagamese',             nativeLabel: 'Nagamese' },
  { code: 'ks',   label: 'Khasi',                nativeLabel: 'Khasi' },
  { code: 'bodo', label: 'Bodo',                 nativeLabel: 'बड़ो' },
  { code: 'ne',   label: 'Nepali',               nativeLabel: 'नेपाली' },
  { code: 'sit',  label: 'Sikkimese',            nativeLabel: 'སིག་གིམ' },
  { code: 'pa',   label: 'Punjabi',              nativeLabel: 'ਪੰਜਾਬੀ' },
  { code: 'or',   label: 'Odia',                 nativeLabel: 'ଓଡ଼ିଆ' },
  { code: 'gom',  label: 'Konkani',              nativeLabel: 'कोंकणी' },
  { code: 'sa',   label: 'Sanskrit',             nativeLabel: 'संस्कृतम्' },
  { code: 'mai',  label: 'Maithili',             nativeLabel: 'मैथिली' },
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
