import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LocaleProvider as RouterLocaleProvider } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import useReminders from '../reminders/useReminders';
import { makeLocale } from './format';
import { languageSession } from './preference';
import messages from './messages';
import fitness from './fitness';
import v4 from './v4';

const dictionary = { ...messages, ...fitness, ...v4 };
const fallback = makeLocale('fr', dictionary);
const LocaleContext = createContext(fallback);

export function LocaleProvider({ children }) {
  const { status, user, touch } = useAuth();
  const id = user?.id;
  const [lang, change] = useState('fr');
  const [offlineAccount, warn] = useState(null);
  const pending = id != null && offlineAccount === id;
  const session = useRef(null);

  useEffect(() => {
    const active = languageSession(id, api, AsyncStorage, (next, offline) => {
      change(next);
      warn(offline ? id : null);
    });
    session.current = active;
    active.load();
    return active.dispose;
  }, [id]);

  const value = useMemo(
    () => ({
      ...makeLocale(lang, dictionary),
      pending,
      setLang: (next) => session.current?.select(next),
    }),
    [lang, pending],
  );
  const { direction } = value;
  useReminders(status, id, lang);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    document.documentElement.lang = lang;
    document.documentElement.dir = direction;
  }, [lang, direction]);

  return (
    <LocaleContext.Provider value={value}>
      <RouterLocaleProvider direction={direction}>
        <View onTouchStart={status === 'member' ? touch : undefined} style={{ flex: 1, direction }} {...(Platform.OS === 'web' && { dir: direction })}>
          {children}
        </View>
      </RouterLocaleProvider>
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  return useContext(LocaleContext);
}
