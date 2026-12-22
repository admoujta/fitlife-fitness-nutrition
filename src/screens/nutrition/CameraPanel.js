import { useLocale } from '../../i18n';
import React, { useEffect, useState } from 'react';
import { Animated, AppState, Linking, Platform, StyleSheet, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { LinearGradient } from 'expo-linear-gradient';
import { useIsFocused } from 'expo-router';
import { useFitTheme } from '../../context/ThemeContext';
import { Button, Icon, IconButton, T, row } from '../../components/ui';

const settings = { barcodeTypes: ['ean8', 'ean13', 'upc_a', 'upc_e', 'itf14'] };
function Frame({ active }) {
  const { reducedMotion } = useFitTheme();
  const [pos] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!active || reducedMotion) return;
    const move = (toValue) =>
      Animated.timing(pos, { toValue, duration: 1450, useNativeDriver: Platform.OS !== 'web' });
    const loop = Animated.loop(Animated.sequence([move(1), move(0)]));
    loop.start();
    return () => loop.stop();
  }, [active, reducedMotion, pos]);
  return (
    <View
      pointerEvents="none"
      style={{ width: '80%', maxWidth: 328, height: 132, alignItems: 'center', justifyContent: 'center' }}
    >
      {['Top', 'Bottom'].flatMap((v) =>
        ['Left', 'Right'].map((h) => (
          <View
            key={v + h}
            style={{
              position: 'absolute',
              [v.toLowerCase()]: 0,
              [h.toLowerCase()]: 0,
              width: 27,
              height: 27,
              borderColor: '#C4FF47',
              ['border' + v + 'Width']: 3,
              ['border' + h + 'Width']: 3,
              ['border' + v + h + 'Radius']: 12,
            }}
          />
        )),
      )}
      {!active && <Icon name="barcode-outline" size={80} color="#BBA7FF" />}
      <Animated.View
        style={{
          position: 'absolute',
          height: 2,
          width: '90%',
          backgroundColor: '#22D3EE',
          boxShadow: '0px 0px 12px #22D3EE',
          transform: [
            {
              translateY:
                active && !reducedMotion
                  ? pos.interpolate({ inputRange: [0, 1], outputRange: [-51, 51] })
                  : 0,
            },
          ],
        }}
      />
    </View>
  );
}

export default function CameraPanel({ onScan }) {
  const { t } = useLocale();
  const focused = useIsFocused();
  const [foreground, setForeground] = useState(AppState.currentState !== 'background');
  const [permission, request, check] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [enabled, enable] = useState(false);
  const [message, show] = useState('');
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      setForeground(state === 'active');
      if (state === 'active') check().catch(() => show('Caméra indisponible.'));
      else setTorch(false);
    });
    return () => sub.remove();
  }, [check]);
  const active = foreground && focused && permission?.granted && enabled;
  async function open() {
    try {
      show('');
      if (Platform.OS === 'web' && !globalThis.navigator?.mediaDevices?.getUserMedia) throw new Error();
      const status = permission?.granted ? permission : await request();
      enable(status.granted);
      if (!status.granted)
        show('Caméra refusée. Autorise-la dans les réglages ou saisis le code ci-dessous.');
    } catch {
      show('Caméra indisponible. Utilise la saisie manuelle.');
    }
  }
  return (
    <View style={{ gap: 12 }}>
      <LinearGradient
        colors={['#231944', '#101524', '#092733']}
        style={{
          height: 246,
          borderRadius: 25,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 18,
        }}
      >
        {active && (
          <CameraView
            facing="back"
            style={StyleSheet.absoluteFill}
            enableTorch={torch}
            barcodeScannerSettings={settings}
            onBarcodeScanned={({ data }) => {
              enable(false);
              onScan(data);
            }}
            onMountError={() => {
              enable(false);
              show('Caméra indisponible. Utilise la saisie manuelle.');
            }}
          />
        )}
        <Frame active={active} />
        <View
          style={[
            row,
            { backgroundColor: '#090B14BB', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
          ]}
        >
          <T kind="small" color="#FFFFFF">
            {active ? t('Centre le code dans le cadre') : t('Codes EAN, UPC et GTIN')}
          </T>
        </View>
        {active && (
          <IconButton
            label={torch ? t('Éteindre la lampe') : t('Allumer la lampe')}
            icon={torch ? 'flash' : 'flash-outline'}
            onPress={() => setTorch(!torch)}
            style={{ position: 'absolute', right: 12, top: 12 }}
          />
        )}
      </LinearGradient>
      {message ? (
        <T accessibilityRole="alert" color="muted">
          {t(message)}
        </T>
      ) : null}
      {active ? (
        <Button
          secondary
          label={t('Arrêter la caméra')}
          onPress={() => {
            enable(false);
            setTorch(false);
          }}
        />
      ) : permission?.canAskAgain === false && !permission?.granted && Platform.OS !== 'web' ? (
        <Button
          label={t('Réglages de la caméra')}
          onPress={() => Linking.openSettings().catch(() => show('Ouvre les réglages de ton appareil.'))}
        />
      ) : (
        <Button label={t('Activer la caméra')} icon="camera-outline" onPress={open} />
      )}
    </View>
  );
}
