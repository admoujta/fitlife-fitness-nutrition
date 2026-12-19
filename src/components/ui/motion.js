import React, { useEffect, useState } from 'react';
import { Animated, Easing, Platform, Pressable } from 'react-native';
import * as Haptics from 'expo-haptics';
import { motion } from '../../constants/theme';
import { useFitTheme } from '../../context/ThemeContext';

export function haptic(success = false) {
  if (Platform.OS === 'web') return;
  const action = success
    ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    : Haptics.selectionAsync();
  action.catch(() => {});
}

export function useTween(target, duration = motion.stats) {
  const { reducedMotion } = useFitTheme();
  const [animated] = useState(() => new Animated.Value(0));
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (reducedMotion) {
      animated.setValue(target);
      return;
    }
    const id = animated.addListener((frame) => setValue(frame.value));
    const animation = Animated.timing(animated, {
      toValue: target,
      duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    animation.start();
    return () => {
      animation.stop();
      animated.removeListener(id);
    };
  }, [animated, target, duration, reducedMotion]);
  return reducedMotion ? target : value;
}

export function Reveal({ children, delay = 0, style, zoom = false }) {
  const { reducedMotion } = useFitTheme();
  const [value] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reducedMotion) return;
    const animation = Animated.timing(value, {
      toValue: 1,
      duration: motion.enter,
      delay,
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [value, reducedMotion, delay]);
  return (
    <Animated.View
      style={[
        style,
        !reducedMotion && {
          opacity: value,
          transform: [
            zoom
              ? { scale: value.interpolate({ inputRange: [0, 1], outputRange: [0.65, 1] }) }
              : { translateY: value.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

const Press = Animated.createAnimatedComponent(Pressable);
export function Touch({ onPress, style, ...props }) {
  const { reducedMotion } = useFitTheme();
  const [scale] = useState(() => new Animated.Value(1));
  function animate(toValue) {
    if (!reducedMotion)
      Animated.timing(scale, {
        toValue,
        duration: motion.press,
        useNativeDriver: Platform.OS !== 'web',
      }).start();
  }
  return (
    <Press
      {...props}
      accessibilityRole={props.accessibilityRole || 'button'}
      onPressIn={() => animate(0.96)}
      onPressOut={() => animate(1)}
      onPress={(event) => {
        if (!reducedMotion) haptic();
        onPress?.(event);
      }}
      style={[style, !reducedMotion && { transform: [{ scale }] }]}
    />
  );
}
