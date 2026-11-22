import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { useColorScheme, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { assertWritable, getAppStorage } from '../services/publicDemo';
import {
  Colors as LightColors,
  CategoryColors as CategoryColorsLight,
  CategoryLightColors as CategoryLightColorsLight,
} from '../constants/colors';

const THEME_STORAGE_KEY = 'tinywins-theme';

export interface ThemeColors {
  background: string;
  card: string;
  cardAlt: string;
  border: string;
  primary: string;
  primaryLight: string;
  primaryDark: string;
  accent: string;
  accentLight: string;
  text: string;
  textSecondary: string;
  textLight: string;
  success: string;
  successLight: string;
  streak: string;
  streakLight: string;
  health: string;
  social: string;
  mindfulness: string;
  productivity: string;
  environment: string;
  white: string;
  black: string;
  shadow: string;
}

export const DarkColors: ThemeColors = {
  background: '#1A1816',
  card: '#252220',
  cardAlt: '#2E2B28',
  border: '#3D3935',
  primary: '#7C9A92',
  primaryLight: '#5A7A72',
  primaryDark: '#A8C5BD',
  accent: '#D4A574',
  accentLight: '#B8895C',
  text: '#E8E2D9',
  textSecondary: '#9A9490',
  textLight: '#6B6763',
  success: '#8BBF9F',
  successLight: '#2D4A3A',
  streak: '#F4A261',
  streakLight: '#4A3220',
  health: '#5A8F7A',
  social: '#6B8FBA',
  mindfulness: '#8B7BBF',
  productivity: '#B8895C',
  environment: '#6B9F97',
  white: '#252220',
  black: '#E8E2D9',
  shadow: 'rgba(0, 0, 0, 0.3)',
};

export const CategoryColorsDark: Record<string, string> = {
  health: DarkColors.health,
  social: DarkColors.social,
  mindfulness: DarkColors.mindfulness,
  productivity: DarkColors.productivity,
  environment: DarkColors.environment,
};

export const CategoryLightColorsDark: Record<string, string> = {
  health: '#2D4A3A',
  social: '#2D3D5A',
  mindfulness: '#3D2D5A',
  productivity: '#4A3220',
  environment: '#2D4A45',
};

type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeContextValue {
  colors: ThemeColors;
  isDark: boolean;
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  categoryColors: Record<string, string>;
  categoryLightColors: Record<string, string>;
}

const ThemeContext = createContext<ThemeContextValue>({
  colors: LightColors,
  isDark: false,
  mode: 'system',
  setMode: () => {},
  categoryColors: {} as Record<string, string>,
  categoryLightColors: {} as Record<string, string>,
});

export const useTheme = () => useContext(ThemeContext);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('system');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (stored === 'light' || stored === 'dark' || stored === 'system') {
          setModeState(stored);
        }
      } catch {
        /* storage unavailable — fall back to default 'system' mode */
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  const setMode = useCallback(async (newMode: ThemeMode) => {
    assertWritable('setThemeMode');
    setModeState(newMode);
    try {
      await getAppStorage().setItem(THEME_STORAGE_KEY, newMode);
    } catch {
      /* storage unavailable — the picker still updates in-memory */
    }
  }, []);

  const isDark = mode === 'system' ? systemScheme === 'dark' : mode === 'dark';

  // Web-only: mirror the mode onto <html data-theme="…"> so the CSS-variable
  // palette in public/index.html swaps immediately. 'system' clears the
  // attribute so the media-query fallback kicks in. Native ignores this —
  // the palette is switched via the JS `colors` object above instead.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const root = document.documentElement;
    if (mode === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', mode);
  }, [mode]);

  // Ternaries are safe here — both branches reference module-scope constants,
  // so the same isDark value always yields the same reference. Wrap the full
  // context value in a single useMemo keyed on the primitives that actually
  // drive it — `isDark` and `mode` — instead of re-listing the derived object
  // references in the dep array (which caused React 19's render-loop guard to
  // trip in production builds under some minification passes).
  const value = useMemo<ThemeContextValue>(
    () => ({
      colors: isDark ? DarkColors : LightColors,
      isDark,
      mode,
      setMode,
      categoryColors: isDark ? CategoryColorsDark : CategoryColorsLight,
      categoryLightColors: isDark ? CategoryLightColorsDark : CategoryLightColorsLight,
    }),
    [isDark, mode, setMode],
  );

  if (!loaded) return null;

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};
