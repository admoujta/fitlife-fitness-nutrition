import React, { useEffect } from 'react';
import { View } from 'react-native';
import { useFitTheme } from '../../context/ThemeContext';
import { Icon, T } from './index';
import { haptic, Reveal, useTween } from './motion';

export function Celebration({ title }) {
  const { theme, reducedMotion } = useFitTheme();
  const t = useTween(1, 1250);
  useEffect(() => {
    if (!reducedMotion) haptic(true);
  }, [reducedMotion]);
  return (
    <View style={{ alignItems: 'center', gap: 8 }}>
      {t < 1 &&
        Array.from({ length: 16 }, (_, i) => {
          const angle = (i * Math.PI) / 8;
          return (
            <View
              key={i}
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: 42,
                left: '50%',
                width: 5,
                height: 9,
                borderRadius: 2,
                opacity: 1 - t,
                backgroundColor: [theme.fitness, theme.primary, theme.goals][i % 3],
                transform: [
                  { translateX: Math.cos(angle) * t * 140 },
                  { translateY: Math.sin(angle) * t * 74 + 32 * t * t },
                  { rotate: t * 360 + 'deg' },
                ],
              }}
            />
          );
        })}
      <Reveal zoom style={{ padding: 18, borderRadius: 48, backgroundColor: theme.fitness + '1A' }}>
        <Icon name="trophy" color="fitness" size={42} />
      </Reveal>
      <T kind="title" style={{ textAlign: 'center' }}>
        {title}
      </T>
    </View>
  );
}
