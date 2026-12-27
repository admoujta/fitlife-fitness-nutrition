import { useLocale } from '../i18n';
import { Avatar, Brand } from '../components/account/Identity';
import { useAuth } from '../context/AuthContext';
import React, { useEffect, useState } from 'react';
import { Animated, Keyboard, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFitTheme } from '../context/ThemeContext';
import { Icon, IconButton, T, row } from '../components/ui';
import { Touch } from '../components/ui/motion';
import { motion } from '../constants/theme';

const tabs = {
  coach: ['sparkles', 'primary', 'Coach'],
  accueil: ['home', 'primary', 'Accueil'],
  fitness: ['barbell', 'fitness', 'Entraînements'],
  nutrition: ['restaurant', 'energy', 'Nutrition'],
  progression: ['stats-chart', 'primary', 'Progression'],
  objectifs: ['flag', 'goals', 'Objectifs'],
};

export function SmartHeader({ onProfile, onAppearance }) {
  const { theme, preference } = useFitTheme();
  const { user } = useAuth();
  const { t } = useLocale();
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
        <View style={{ flex: 1 }}>
          <Brand />
        </View>
        <IconButton
          icon={preference === 'system' ? 'contrast-outline' : theme.dark ? 'moon-outline' : 'sunny-outline'}
          label={t('Changer le thème')}
          onPress={onAppearance}
          style={{ backgroundColor: 'transparent' }}
          color="text"
        />
        <Touch accessibilityLabel={t('Mon profil')} onPress={onProfile} style={{ padding: 3 }}>
          <Avatar user={user} />
        </Touch>
      </View>
    </LinearGradient>
  );
}

export function CustomTabBar({ state, emitter, navigateToTab }) {
  const { t, rtl } = useLocale();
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
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () =>
      setTyping(true),
    );
    const hide = Keyboard.addListener('keyboardDidHide', () => setTyping(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  if (typing) return null;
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
            transform: [{ translateX: Animated.multiply(index, rtl ? -size : size) }],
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
          const [icon, accent, label] = tabs[route.name];
          const tint = active ? theme[accent] : theme.muted;
          return (
            <Touch
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={t(label)}
              accessibilityState={{ selected: active }}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
              onPress={() => {
                const event = emitter.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!event.defaultPrevented && !active) navigateToTab(route.key);
              }}
              style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, minHeight: 65 }}
            >
              {route.name === 'coach' ? (
                <LinearGradient
                  colors={['#8850F4', '#5933C2']}
                  style={{ borderRadius: 16, padding: 5, boxShadow: '0 2px 14px #8B5CF65A' }}
                >
                  <Icon name="sparkles" size={18} color="#FFFFFF" />
                </LinearGradient>
              ) : (
                <Icon name={active ? icon : icon + '-outline'} size={22} color={tint} />
              )}
              <T
                kind="label"
                color={tint}
                style={{ fontSize: width < 390 ? 10 : width < 600 ? 11 : 13, textAlign: 'center' }}
              >
                {t(
                  width < 580
                    ? { fitness: 'Sport', progression: 'Bilan', nutrition: 'Repas' }[route.name] || label
                    : label,
                )}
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
