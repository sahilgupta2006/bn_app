import React, { createContext, useState, useContext } from 'react';

// Import translation files
import en from '../translations/en.json';
import hi from '../translations/hi.json';
import kn from '../translations/kn.json';

const translations = { en, hi, kn };

const LanguageContext = createContext();

export const LanguageProvider = ({ children }) => {
  const [locale, setLocale] = useState('en'); // Default language

  const translate = (key) => {
    return translations[locale][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ locale, setLocale, translate }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
