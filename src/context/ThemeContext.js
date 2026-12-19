import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, useColorScheme } from 'react-native';
import { useFonts } from 'expo-font';
import { Manrope_500Medium } from '@expo-google-fonts/manrope/500Medium';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { Manrope_800ExtraBold } from '@expo-google-fonts/manrope/800ExtraBold';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { lightTheme, darkTheme } from '../constants/theme';

const ThemeContext = createContext(null);
const storageKey = 'fitlife.appearance';
const preferences = ['system', 'light', 'dark'];

export function ThemeProvider({ children }) {
  const [fonts] = useFonts({ Manrope_500Medium, Manrope_700Bold, Manrope_800ExtraBold });
  const system = useColorScheme();
  const [preference, setPreference] = useState('dark');
  const [reducedMotion, setReducedMotion] = useState(true);
  const changed = useRef(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(storageKey)
      .then((value) => {
        if (active && !changed.current && preferences.includes(value)) setPreference(value);
      })
      .catch(() => {});
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (active) setReducedMotion(value);
      })
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReducedMotion);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  function selectTheme(value) {
    if (!preferences.includes(value)) return;
    changed.current = true;
    setPreference(value);
    AsyncStorage.setItem(storageKey, value).catch(() => {});
  }

  const dark = preference === 'dark' || (preference === 'system' && system === 'dark');
  return (
    <ThemeContext.Provider
      value={{ fonts, theme: dark ? darkTheme : lightTheme, preference, selectTheme, reducedMotion }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useFitTheme() {
  return useContext(ThemeContext);
}
