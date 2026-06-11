import { createContext, useState, useEffect } from 'react';

export const SettingsContext = createContext();

export const SettingsProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => localStorage.getItem('bn_theme') || 'dark');
  const [fontFamily, setFontFamily] = useState(() => localStorage.getItem('bn_font') || "'Inter', sans-serif");
  const [fontSize, setFontSize] = useState(() => localStorage.getItem('bn_font_size') || '16px');
  const [zoom, setZoom] = useState(() => parseFloat(localStorage.getItem('bn_zoom')) || 1);

  useEffect(() => {
    localStorage.setItem('bn_theme', theme);
    localStorage.setItem('bn_font', fontFamily);
    localStorage.setItem('bn_font_size', fontSize);
    localStorage.setItem('bn_zoom', zoom);
    
    // Apply settings to body
    document.body.className = `theme-${theme}`;
    document.body.style.fontFamily = fontFamily;
    document.documentElement.style.setProperty('--base-font-size', fontSize);
    
    // Zoom doesn't work well on body in all browsers without breaking layout, 
    // standard CSS zoom property on root/html works best in webkit.
    document.documentElement.style.zoom = zoom;
  }, [theme, fontFamily, fontSize, zoom]);

  return (
    <SettingsContext.Provider value={{ theme, setTheme, fontFamily, setFontFamily, fontSize, setFontSize, zoom, setZoom }}>
      {children}
    </SettingsContext.Provider>
  );
};
