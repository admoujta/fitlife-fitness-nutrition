import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { Reveal, Touch, useTween, haptic } from './motion';
import { useLocale } from '../../i18n';
import { normalizeDigits } from '../../i18n/format';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFitTheme } from '../../context/ThemeContext';
import { CORNER, SPACE, TYPE, gradients } from '../../constants/theme';

export function T({ children, kind = 'body', color, style, ...props }) {
  const { rtl } = useLocale();
  const { theme, fonts } = useFitTheme();
  const fontFamily = { 500: 'Manrope_500Medium', 700: 'Manrope_700Bold', 800: 'Manrope_800ExtraBold' }[
    TYPE[kind].fontWeight
  ];
  return (
    <Text
      {...props}
      style={[
        TYPE[kind],
        fonts && !rtl && { fontFamily, fontWeight: 'normal' },
        { color: theme[color] || color || theme.text },
        style,
        rtl && { letterSpacing: 0, writingDirection: 'rtl' },
      ]}
    >
      {children}
    </Text>
  );
}

export function Icon({ name, size = 22, color }) {
  const { theme } = useFitTheme();
  const { rtl } = useLocale();
  const glyph = rtl
    ? name.replace(
        /^(arrow|chevron)-(back|forward)(?=-outline$|$)/,
        (_, base, way) => base + '-' + (way === 'back' ? 'forward' : 'back'),
      )
    : name;
  return <Ionicons name={glyph} size={size} color={theme[color] || color || theme.primary} />;
}

export function Screen({ children, compact, refreshing = false, onRefresh, scrollRef, style, ...props }) {
  const { theme } = useFitTheme();
  const { width } = useWindowDimensions();
  return (
    <ScrollView
      {...props}
      ref={scrollRef}
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={[
        styles.screen,
        { padding: width >= 768 ? 28 : 16 },
        compact && { maxWidth: 680 },
        style,
      ]}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        ) : undefined
      }
    >
      {children}
    </ScrollView>
  );
}

export function PageIntro({ title, subtitle, action, icon, accent = 'primary' }) {
  const { theme } = useFitTheme();
  return (
    <View style={[styles.row, { marginBottom: 4 }]}>
      <View style={{ flex: 1, gap: 6, minWidth: 0 }}>
        <View style={[row, { gap: 10 }]}>
          {icon && (
            <View style={{ backgroundColor: theme[accent] + '18', padding: 10, borderRadius: 16 }}>
              <Icon name={icon} size={22} color={accent} />
            </View>
          )}
          <T kind="display" style={{ flexShrink: 1, ...(action && { fontSize: 28 }) }}>
            {title}
          </T>
        </View>
        {subtitle ? <T color="muted">{subtitle}</T> : null}
      </View>
      {action}
    </View>
  );
}

export function Card({ children, style, tone = 'surface', delay = 0, gradient, ...props }) {
  const { theme } = useFitTheme();
  return (
    <Reveal
      delay={delay}
      {...props}
      style={[
        styles.card,
        { overflow: 'hidden', boxShadow: theme.dark ? '0 6px 18px #00000020' : '0 6px 16px #4233800A' },
        {
          backgroundColor: theme[tone] || theme.surface,
          borderColor: tone === 'surface' ? theme.border : 'transparent',
        },
        style,
      ]}
    >
      {gradient && (
        <LinearGradient
          pointerEvents="none"
          colors={gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      )}
      {children}
    </Reveal>
  );
}

export function Columns({ children, breakpoint = 760 }) {
  const { width } = useWindowDimensions();
  const wide = width >= breakpoint;
  return (
    <View style={{ flexDirection: wide ? 'row' : 'column', gap: SPACE.lg, alignItems: 'stretch' }}>
      {React.Children.map(
        children,
        (child) =>
          child && <View style={{ flex: wide ? 1 : undefined, minWidth: 0, gap: SPACE.lg }}>{child}</View>,
      )}
    </View>
  );
}

export function Button({
  label,
  icon,
  onPress,
  secondary = false,
  destructive = false,
  busy = false,
  disabled = false,
  style,
  accent = 'primary',
}) {
  const { theme } = useFitTheme();
  const color = destructive
    ? theme.error
    : secondary
      ? theme[accent]
      : ['fitness', 'energy', 'water'].includes(accent)
        ? '#090B14'
        : theme.onPrimary;
  return (
    <Touch
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={[
        styles.button,
        {
          overflow: 'hidden',
          backgroundColor: destructive ? theme.errorSoft : theme.surfaceAlt,
          opacity: disabled || busy ? 0.55 : 1,
          ...(!secondary && !destructive && { boxShadow: '0 4px 16px ' + theme[accent] + '24' }),
        },
        style,
      ]}
    >
      {!secondary && !destructive && (
        <LinearGradient
          colors={gradients[accent]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      )}
      {busy ? (
        <ActivityIndicator color={color} />
      ) : (
        <>
          {icon ? <Icon name={icon} color={color} size={19} /> : null}
          <T
            kind="label"
            color={color}
            style={{ flexShrink: 1, fontSize: 15, lineHeight: 21, textAlign: 'center' }}
          >
            {label}
          </T>
        </>
      )}
    </Touch>
  );
}

export function IconButton({ icon, label, onPress, disabled, color, style }) {
  const { theme } = useFitTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconButton,
        { backgroundColor: theme.surfaceAlt, opacity: disabled ? 0.4 : pressed ? 0.7 : 1 },
        style,
      ]}
    >
      <Icon name={icon} color={color} />
    </Pressable>
  );
}

export function Input({ label, style, ...props }) {
  const { rtl } = useLocale();
  const { theme } = useFitTheme();
  return (
    <View style={[{ gap: 6 }, style]}>
      {label ? (
        <T kind="label" color="muted">
          {label}
        </T>
      ) : null}
      <TextInput
        accessibilityLabel={props.accessibilityLabel || label}
        placeholderTextColor={theme.muted}
        {...props}
        onChangeText={
          props.onChangeText && ['number-pad', 'decimal-pad', 'numeric'].includes(props.keyboardType)
            ? (v) => props.onChangeText(normalizeDigits(v))
            : props.onChangeText
        }
        style={[
          styles.input,
          { textAlign: rtl ? 'right' : 'left' },
          { color: theme.text, borderColor: theme.border, backgroundColor: theme.background },
          props.multiline && { minHeight: 80, textAlignVertical: 'top' },
        ]}
      />
    </View>
  );
}

export function SectionHeader({ title, detail, action, onPress }) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <T kind="section">{title}</T>
        {detail ? (
          <T kind="small" color="muted">
            {detail}
          </T>
        ) : null}
      </View>
      {action ? (
        <Pressable
          accessibilityRole="button"
          onPress={onPress}
          style={{ paddingVertical: 10, paddingStart: 6, flexShrink: 1 }}
        >
          <T kind="label" color="primary">
            {action}
          </T>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Chip({ label, active = false, onPress, icon, accent }) {
  const { theme } = useFitTheme();
  const color = active ? (theme.dark ? '#090B14' : '#FFFFFF') : theme.muted;
  return (
    <Touch
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        minHeight: 44,
        paddingVertical: 11,
        paddingHorizontal: 12,
        borderRadius: CORNER.pill,
        backgroundColor: active ? theme[accent || 'primary'] : theme.surfaceAlt,
      }}
    >
      {icon && <Icon name={icon} color={color} size={17} />}
      <T kind="label" color={color} style={{ flexShrink: 1 }}>
        {label}
      </T>
    </Touch>
  );
}

export function Chips({ values, value, onChange, accent, horizontal }) {
  const options = values.map((item) => (
    <Chip
      accent={accent}
      icon={item.icon}
      key={item.value}
      label={item.label}
      active={value === item.value}
      onPress={() => onChange(item.value)}
    />
  ));
  return horizontal ? (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      {options}
    </ScrollView>
  ) : (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{options}</View>
  );
}

export function Feedback({ message, error = false }) {
  const { theme } = useFitTheme();
  const { t } = useLocale();
  if (!message) return null;
  return (
    <Reveal
      accessibilityRole={error ? 'alert' : undefined}
      accessibilityLiveRegion="polite"
      style={[
        styles.row,
        {
          padding: 12,
          borderRadius: 12,
          backgroundColor: error ? theme.errorSoft : theme.primarySoft,
          justifyContent: 'flex-start',
        },
      ]}
    >
      <Icon
        name={error ? 'alert-circle-outline' : 'checkmark-circle-outline'}
        color={error ? 'error' : 'success'}
      />
      <T color={error ? 'error' : 'success'} style={{ flex: 1 }}>
        {t(message)}
      </T>
    </Reveal>
  );
}

export function SuccessToast({ message, clear }) {
  const { reducedMotion } = useFitTheme();
  useEffect(() => {
    if (!message) return;
    if (!reducedMotion) haptic(true);
    const timer = setTimeout(() => clear(''), 3200);
    return () => clearTimeout(timer);
  }, [message, clear, reducedMotion]);
  return <Feedback message={message} />;
}

export function ErrorState({ message, retry }) {
  const { t } = useLocale();
  return (
    <View style={{ gap: 8 }}>
      <Feedback message={message || 'Données indisponibles.'} error />
      {retry ? <Button label={t('Réessayer')} icon="refresh-outline" secondary onPress={retry} /> : null}
    </View>
  );
}

export function EmptyState({ icon = 'leaf-outline', title, message, action, onPress }) {
  return (
    <View style={{ alignItems: 'center', gap: 8, paddingVertical: 20 }}>
      <Icon name={icon} size={34} />
      <T kind="section" style={{ textAlign: 'center' }}>
        {title}
      </T>
      {message ? (
        <T color="muted" style={{ textAlign: 'center' }}>
          {message}
        </T>
      ) : null}
      {action ? <Button label={action} onPress={onPress} secondary /> : null}
    </View>
  );
}

export function Skeleton({ height = 110 }) {
  const { t } = useLocale();
  const { theme, reducedMotion } = useFitTheme();
  const [opacity] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (reducedMotion) return;
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.45, duration: 650, useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(opacity, { toValue: 1, duration: 650, useNativeDriver: Platform.OS !== 'web' }),
      ]),
    );
    animation.start();
    return () => {
      animation.stop();
      opacity.setValue(1);
    };
  }, [opacity, reducedMotion]);
  return (
    <Animated.View
      accessibilityLabel={t('Chargement')}
      style={{ height, borderRadius: CORNER.card, backgroundColor: theme.surfaceAlt, opacity }}
    />
  );
}

export function Counter({ value, digits = 0, ...props }) {
  const { number } = useLocale();
  const current = useTween(Number(value) || 0);
  return (
    <T kind="metric" numberOfLines={1} adjustsFontSizeToFit {...props}>
      {value == null ? '—' : number(current, digits)}
    </T>
  );
}

export function Metric({ label, value, unit, icon, color = 'primary' }) {
  return (
    <View style={{ flex: 1, minWidth: 0, gap: 5 }}>
      {icon ? <Icon name={icon} color={color} size={20} /> : null}
      <T color="muted" kind="label">
        {label}
      </T>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 4 }}>
        {typeof value === 'number' ? (
          <Counter value={value} />
        ) : (
          <T kind="metric" style={{ flexShrink: 1 }} numberOfLines={1} adjustsFontSizeToFit>
            {value ?? '—'}
          </T>
        )}
        {unit ? (
          <T kind="small" color="muted">
            {unit}
          </T>
        ) : null}
      </View>
    </View>
  );
}

export function ProgressBar({ value, color = 'primary' }) {
  const { theme, reducedMotion } = useFitTheme();
  const percentage = Math.max(0, Math.min(1, value || 0));
  const [progress] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reducedMotion) progress.setValue(percentage);
    else {
      const animation = Animated.timing(progress, {
        toValue: percentage,
        duration: 610,
        useNativeDriver: false,
      });
      animation.start();
      return () => animation.stop();
    }
  }, [percentage, progress, reducedMotion]);
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(percentage * 100) }}
      style={{ height: 7, backgroundColor: theme.track, borderRadius: 8, overflow: 'hidden' }}
    >
      <Animated.View
        style={{
          height: '100%',
          backgroundColor: theme[color],
          borderRadius: 8,
          width: progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
        }}
      />
    </View>
  );
}

export function Sheet({ visible, title, onClose, children, scrollEnabled = true }) {
  const { t, direction } = useLocale();
  const { theme, reducedMotion } = useFitTheme();
  return (
    <Modal
      visible={visible}
      transparent
      animationType={reducedMotion ? 'none' : 'slide'}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <SafeAreaView
          {...(Platform.OS === 'web' && { dir: direction })}
          style={{ direction, flex: 1, justifyContent: 'flex-end', backgroundColor: '#0007' }}
        >
          <View
            style={{
              maxHeight: '94%',
              width: '100%',
              maxWidth: 600,
              alignSelf: 'center',
              backgroundColor: theme.surface,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              padding: 20,
              gap: 12,
            }}
          >
            <View style={styles.row}>
              <T kind="title" style={{ flex: 1 }}>
                {title}
              </T>
              <IconButton label={t('Fermer')} icon="close" onPress={onClose} />
            </View>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              scrollEnabled={scrollEnabled}
              style={{ minHeight: 0, flexShrink: 1 }}
              contentContainerStyle={{ gap: 16, paddingBottom: 24 }}
            >
              {children}
            </ScrollView>
          </View>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export const row = { flexDirection: 'row', alignItems: 'center', gap: 12 };
const styles = StyleSheet.create({
  screen: { width: '100%', maxWidth: 1080, alignSelf: 'center', paddingBottom: 36, gap: SPACE.lg },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACE.md },
  card: { borderWidth: 1, borderRadius: CORNER.card, padding: SPACE.lg, gap: SPACE.md },
  button: {
    minHeight: 48,
    borderRadius: CORNER.input,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  iconButton: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  input: {
    minWidth: 0,
    minHeight: 48,
    padding: 12,
    borderWidth: 1,
    borderRadius: CORNER.input,
    fontSize: 16,
  },
});
