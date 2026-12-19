import React, { useEffect, useState } from 'react';
import { Animated, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFitTheme } from '../context/ThemeContext';
import { Icon, IconButton, T, row } from '../components/ui';
import { Touch } from '../components/ui/motion';
import { gradients, motion } from '../constants/theme';

const tabs = {
  Accueil: ['home', 'primary'],
  Entraînements: ['barbell', 'fitness'],
  Nutrition: ['restaurant', 'energy'],
  Progression: ['stats-chart', 'primary'],
  Objectifs: ['flag', 'goals'],
};

export function SmartHeader({ onProfile, onAppearance }) {
  const { theme, preference } = useFitTheme();
  const { top } = useSafeAreaInsets();
  return (
    <LinearGradient
      colors={[theme.dark ? '#17142B' : '#EAE6FF', theme.background]}
      style={{ paddingTop: top }}
    >
      <View
        style={[
          row,
          { width: '100%', maxWidth: 1080, alignSelf: 'center', paddingHorizontal: 18, height: 60, gap: 8 },
        ]}
      >
        <LinearGradient
          colors={gradients.primary}
          style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 12 }}
        >
          <Icon name="pulse" size={24} color="#FFFFFF" />
        </LinearGradient>
        <T kind="title" style={{ flex: 1, fontSize: 22, letterSpacing: -1 }}>
          Fit
          <T kind="title" color="primary" style={{ fontSize: 22 }}>
            Life
          </T>
        </T>
        <IconButton
          icon={preference === 'system' ? 'contrast-outline' : theme.dark ? 'moon-outline' : 'sunny-outline'}
          label="Changer le thème"
          onPress={onAppearance}
          style={{ backgroundColor: 'transparent' }}
          color="text"
        />
        <IconButton
          icon="person-circle-outline"
          label="Mon profil"
          onPress={onProfile}
          color="muted"
          style={{ backgroundColor: 'transparent' }}
        />
      </View>
    </LinearGradient>
  );
}

export function CustomTabBar({ state, navigation }) {
  const { width } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const { theme, reducedMotion } = useFitTheme();
  const [index] = useState(() => new Animated.Value(state.index));
  const [barWidth, setWidth] = useState(0);
  useEffect(() => {
    const slide = Animated.timing(index, {
      toValue: state.index,
      duration: reducedMotion ? 0 : motion.switch,
      useNativeDriver: Platform.OS !== 'web',
    });
    slide.start();
    return () => slide.stop();
  }, [index, reducedMotion, state.index]);
  const size = barWidth / state.routes.length;
  const color = theme[tabs[state.routes[state.index].name][1]];
  return (
    <View
      style={{
        backgroundColor: theme.background,
        paddingBottom: Math.max(8, bottom),
        paddingHorizontal: 10,
        paddingTop: 5,
      }}
    >
      <View
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        style={{
          alignSelf: 'center',
          width: '100%',
          maxWidth: 740,
          borderRadius: 25,
          overflow: 'hidden',
          flexDirection: 'row',
          borderWidth: 1,
          borderColor: theme.border,
          backgroundColor: theme.glass,
        }}
      >
        {Platform.OS !== 'android' && (
          <BlurView intensity={24} tint={theme.dark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
        )}
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            width: size,
            alignItems: 'center',
            transform: [{ translateX: Animated.multiply(index, size) }],
          }}
        >
          <View
            style={{
              width: 32,
              height: 3,
              backgroundColor: color,
              borderRadius: 4,
              boxShadow: '0 2px 12px ' + color,
            }}
          />
        </Animated.View>
        {state.routes.map((route, i) => {
          const active = state.index === i;
          const [icon, accent] = tabs[route.name];
          const tint = active ? theme[accent] : theme.muted;
          return (
            <Touch
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={route.name}
              accessibilityState={{ selected: active }}
              onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
              onPress={() => {
                const event = navigation.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!event.defaultPrevented && !active) navigation.navigate(route.name);
              }}
              style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, minHeight: 65 }}
            >
              <Icon name={active ? icon : icon + '-outline'} size={22} color={tint} />
              <T kind="label" color={tint} style={{ fontSize: width < 390 ? 10 : width < 600 ? 11 : 13 }}>
                {route.name === 'Entraînements' && width < 600 ? 'Fitness' : route.name}
              </T>
            </Touch>
          );
        })}
      </View>
    </View>
  );
}

export function AppearanceFade() {
  const { theme, reducedMotion } = useFitTheme();
  const [opacity] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reducedMotion) return;
    opacity.setValue(0.42);
    const animation = Animated.timing(opacity, {
      toValue: 0,
      duration: motion.switch,
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [theme, opacity, reducedMotion]);
  return reducedMotion ? null : (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: theme.background, opacity }]}
    />
  );
}
