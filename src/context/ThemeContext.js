import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { ThemeProvider as MuiThemeProvider, CssBaseline, GlobalStyles } from '@mui/material';
import { MATTE_THEMES } from '../constants/constants';
import { createLoreTheme } from '../constants/theme';
import { APP_FONTS, DEFAULT_APP_FONT } from '../constants/fonts';
import { savePreference, onPreferencesSynced } from '../utils/preferences';

const ThemeContext = createContext({
  activeThemeKey: 'warm_sand',
  setThemeKey: () => {},
  themes: MATTE_THEMES,
  currentThemeConfig: MATTE_THEMES.warm_sand,
  appFontKey: DEFAULT_APP_FONT,
  setAppFontKey: () => {},
});

export const LoreThemeProvider = ({ children }) => {
  const [activeThemeKey, setActiveThemeKey] = useState('warm_sand');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const readSavedTheme = () => {
      try {
        const savedTheme = localStorage.getItem('lorebook_theme_key');
        // Sin tema guardado (p. ej. una cuenta nueva) se vuelve al original
        setActiveThemeKey(savedTheme && MATTE_THEMES[savedTheme] ? savedTheme : 'warm_sand');
      } catch (e) {
        console.warn('Could not read theme from localStorage', e);
      }
    };
    readSavedTheme();
    setMounted(true);
    return onPreferencesSynced(readSavedTheme);
  }, []);

  const handleSetTheme = (themeKey) => {
    if (MATTE_THEMES[themeKey]) {
      setActiveThemeKey(themeKey);
      savePreference('lorebook_theme_key', themeKey);
    }
  };

  // Fuente única de la aplicación
  const [appFontKey, setAppFontKeyState] = useState(DEFAULT_APP_FONT);

  useEffect(() => {
    const readSavedFont = () => {
      try {
        const saved = localStorage.getItem('lorebook_app_font');
        setAppFontKeyState(saved && APP_FONTS[saved] ? saved : DEFAULT_APP_FONT);
      } catch (e) { /* almacenamiento no disponible */ }
    };
    readSavedFont();
    return onPreferencesSynced(readSavedFont);
  }, []);

  const handleSetAppFont = (fontKey) => {
    if (APP_FONTS[fontKey]) {
      setAppFontKeyState(fontKey);
      savePreference('lorebook_app_font', fontKey);
    }
  };

  const appFont = APP_FONTS[appFontKey];

  const muiTheme = useMemo(() => {
    return createLoreTheme(activeThemeKey);
  }, [activeThemeKey]);

  const currentThemeConfig = MATTE_THEMES[activeThemeKey] || MATTE_THEMES.warm_sand;

  return (
    <ThemeContext.Provider
      value={{
        activeThemeKey,
        setThemeKey: handleSetTheme,
        themes: MATTE_THEMES,
        currentThemeConfig,
        appFontKey,
        setAppFontKey: handleSetAppFont,
      }}
    >
      <MuiThemeProvider theme={muiTheme}>
        <CssBaseline />
        <GlobalStyles
          styles={{ ':root': { '--app-font': appFont.family, '--app-font-scale': appFont.scale, '--app-font-strong': appFont.strong } }}
        />
        {children}
      </MuiThemeProvider>
    </ThemeContext.Provider>
  );
};

export const useLoreTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useLoreTheme must be used within a LoreThemeProvider');
  }
  return context;
};
