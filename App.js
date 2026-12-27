import React from 'react';
import { Platform } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from './src/context/ThemeContext';
import { AuthProvider } from './src/context/AuthContext';
import { LocaleProvider } from './src/i18n';
import RootNavigator from './src/navigation/RootNavigator';

// Hand off to the branded session view on the first layout, even offline.
if (Platform.OS !== 'web') SplashScreen.preventAutoHideAsync().catch(() => {});

export default function App() {
  return (
    <SafeAreaProvider
      onLayout={() => {
        if (Platform.OS !== 'web') SplashScreen.hide();
      }}
    >
      <ThemeProvider>
        <AuthProvider>
          <LocaleProvider>
            <RootNavigator />
          </LocaleProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
