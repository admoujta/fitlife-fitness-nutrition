import React, { useState } from 'react';
import {
  View,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Image,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Brand } from './Identity';
import { Icon, IconButton, T, row } from '../ui';
import { Reveal } from '../ui/motion';
import { useFitTheme } from '../../context/ThemeContext';

export const webPreview = Platform.OS === 'web' && !__DEV__ && !process.env.EXPO_PUBLIC_API_URL;

export function Sprint({ style }) {
  const { theme } = useFitTheme();
  return (
    <Reveal style={[{ overflow: 'hidden', backgroundColor: '#090B14', borderRadius: 28 }, style]}>
      <Image
        source={require('../../../assets/fitness/sprint.jpg')}
        resizeMode="cover"
        style={{ width: '100%', height: '100%' }}
      />
      <LinearGradient
        colors={['#090B1400', '#090B1400', theme.dark ? '#090B14CC' : '#090B1455']}
        style={StyleSheet.absoluteFill}
      />
    </Reveal>
  );
}

export function AccountPage({ children, back = false, welcome = false }) {
  const { theme, selectTheme } = useFitTheme();
  const { width, height } = useWindowDimensions();
  const wide = width >= 880;
  return (
    <SafeAreaView style={{ backgroundColor: theme.background, flex: 1 }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            flexGrow: 1,
            alignItems: 'center',
            paddingHorizontal: width < 380 ? 17 : 22,
            paddingVertical: 14,
          }}
        >
          <View style={{ width: '100%', maxWidth: wide ? 1100 : 480, flexGrow: 1 }}>
            <View style={[row, { justifyContent: 'space-between', marginBottom: 14 }]}>
              {back && (
                <IconButton
                  label="Retour"
                  icon="arrow-back"
                  onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
                />
              )}
              <Brand />
              <IconButton
                label="Changer le thème"
                icon={theme.dark ? 'sunny-outline' : 'moon-outline'}
                color="text"
                onPress={() => selectTheme(theme.dark ? 'light' : 'dark')}
              />
            </View>
            <View
              style={{
                flexGrow: 1,
                justifyContent: 'center',
                flexDirection: wide ? 'row' : 'column',
                alignItems: 'center',
                gap: wide ? 52 : 18,
              }}
            >
              {wide ? (
                <Sprint style={{ width: '49%', height: Math.min(620, height * 0.74, width * 0.51) }} />
              ) : welcome ? (
                <Sprint
                  style={{ width: '100%', height: Math.min(width - 36, Math.max(238, height * 0.408)) }}
                />
              ) : null}
              <Reveal
                delay={90}
                style={{
                  width: '100%',
                  maxWidth: wide ? 438 : 480,
                  flexShrink: 1,
                  gap: 16,
                  paddingBottom: 12,
                }}
              >
                {webPreview && (welcome || back) && (
                  <T kind="small" color="primary">
                    Aperçu en lecture seule · Connexion et inscription indisponibles tant que le serveur est
                    hors ligne.
                  </T>
                )}
                {children}
              </Reveal>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Field({ label, icon, secret = false, error, style, ...props }) {
  const { theme, fonts } = useFitTheme();
  const [show, setShow] = useState(false);
  const [focused, setFocused] = useState(false);
  return (
    <View style={[{ gap: 6, minWidth: 0 }, style]}>
      <T kind="label">{label}</T>
      <View
        style={[
          row,
          {
            minHeight: 51,
            paddingLeft: 13,
            gap: 9,
            borderWidth: 1,
            borderRadius: 15,
            borderColor: error ? theme.error : focused ? theme.primary : theme.border,
            backgroundColor: theme.surface,
          },
        ]}
      >
        <Icon name={icon} size={19} color={focused ? 'primary' : 'muted'} />
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={theme.muted}
          secureTextEntry={secret && !show}
          autoCorrect={false}
          autoCapitalize="none"
          {...props}
          onFocus={() => setFocused(true)}
          onBlur={(event) => {
            setFocused(false);
            props.onBlur?.(event);
          }}
          style={{
            flex: 1,
            minWidth: 0,
            minHeight: 48,
            paddingRight: 8,
            color: theme.text,
            fontSize: 16,
            fontFamily: fonts ? 'Manrope_500Medium' : undefined,
            ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
          }}
        />
        {secret && (
          <IconButton
            label={(show ? 'Masquer ' : 'Afficher ') + label.toLowerCase()}
            icon={show ? 'eye-off-outline' : 'eye-outline'}
            color="muted"
            onPress={() => setShow(!show)}
            style={{ backgroundColor: 'transparent' }}
          />
        )}
      </View>
      {!!error && (
        <T accessibilityRole="alert" kind="small" color="error">
          {error}
        </T>
      )}
    </View>
  );
}

export function NameFields({ field }) {
  return (
    <View style={[row, { alignItems: 'flex-start', gap: 10 }]}>
      <Field
        {...field('first_name')}
        icon="person-outline"
        label="Prénom"
        maxLength={150}
        autoComplete="given-name"
        autoCapitalize="words"
        style={{ flex: 1 }}
      />
      <Field
        {...field('last_name')}
        icon="person-outline"
        label="Nom"
        maxLength={150}
        autoComplete="family-name"
        autoCapitalize="words"
        style={{ flex: 1 }}
      />
    </View>
  );
}

export function EmailField({ field }) {
  return (
    <Field
      {...field('email')}
      label="Adresse e-mail"
      icon="mail-outline"
      autoComplete="email"
      keyboardType="email-address"
      maxLength={254}
    />
  );
}
