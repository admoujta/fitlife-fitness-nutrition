import React from 'react';
import { Image, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFitTheme } from '../../context/ThemeContext';
import { T, Chip, row } from '../ui';
import { Reveal } from '../ui/motion';
import { initials } from '../../screens/auth/accountValues';

export function Brand() {
  return (
    <View style={[row, { gap: 8 }]}>
      <Reveal zoom>
        <Image
          source={require('../../../assets/brand/mark.png')}
          style={{ width: 40, height: 40, borderRadius: 13 }}
        />
      </Reveal>
      <T kind="title">
        Fit
        <T kind="title" color="primary">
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
  const { preference, selectTheme } = useFitTheme();
  return (
    <View style={[row, { flexWrap: 'wrap', gap: 8 }]}>
      {[
        ['dark', 'Sombre', 'moon'],
        ['light', 'Clair', 'sunny'],
        ['system', 'Auto', 'contrast'],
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
