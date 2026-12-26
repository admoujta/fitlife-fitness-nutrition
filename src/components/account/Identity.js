import { languages } from '../../i18n/format';
import { useLocale } from '../../i18n';
import React from 'react';
import { Image, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFitTheme } from '../../context/ThemeContext';
import { T, Chip, row, Feedback } from '../ui';
import { Reveal } from '../ui/motion';
import { initials } from '../../screens/auth/accountValues';

export function Brand() {
  const { theme } = useFitTheme();
  return (
    <View style={[row, { gap: 8, direction: 'ltr', alignSelf: 'flex-start' }]}>
      <Reveal zoom style={{ borderRadius: 16, boxShadow: '0 3px 18px ' + theme.primary + '33' }}>
        <Image
          source={require('../../../assets/brand/mark.png')}
          style={{ width: 40, height: 40, borderRadius: 13 }}
        />
      </Reveal>
      <T kind="title">
        Fit
        <T kind="title" color="fitness">
          Life
        </T>
      </T>
    </View>
  );
}

export function Avatar({ user, size = 38 }) {
  const { theme } = useFitTheme();
  return (
    <LinearGradient
      colors={['#8B5CF6', '#5B29CB']}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: theme.primary + '66',
      }}
    >
      <T kind="section" color="#FFFFFF" style={{ fontSize: size * 0.36, lineHeight: size * 0.55 }}>
        {initials(user)}
      </T>
    </LinearGradient>
  );
}

export function ThemeChoices({ onSelect }) {
  const { t } = useLocale();
  const { preference, selectTheme } = useFitTheme();
  return (
    <View style={[row, { flexWrap: 'wrap', gap: 8 }]}>
      {[
        ['dark', t('Sombre'), 'moon'],
        ['light', t('Clair'), 'sunny'],
        ['system', t('Auto'), 'contrast'],
      ].map(([value, label, icon]) => (
        <Chip
          key={value}
          label={label}
          icon={icon}
          active={preference === value}
          onPress={() => {
            selectTheme(value);
            onSelect?.();
          }}
        />
      ))}
    </View>
  );
}

export function LanguageChoices() {
  const { lang, setLang, t, pending } = useLocale();
  return (
    <View style={{ gap: 8 }}>
      <View style={[row, { flexWrap: 'wrap', gap: 8 }]}>
        {Object.entries(languages).map(([code, label]) => (
          <Chip key={code} label={label} active={lang === code} onPress={() => setLang(code)} />
        ))}
      </View>
      {pending && (
        <Feedback error message={t('Langue choisie sur cet appareil. Synchronisation en attente.')} />
      )}
    </View>
  );
}
