import { useIsFocused } from 'expo-router';
import React, { useEffect, useCallback, useRef, useState } from 'react';
import { AppState, View } from 'react-native';
import Svg, { Circle, Ellipse, G } from 'react-native-svg';
import { Button, Card, ErrorState, Icon, Skeleton, T, row } from '../../components/ui';
import { Touch } from '../../components/ui/motion';
import { useLocale } from '../../i18n';
import { useFitTheme } from '../../context/ThemeContext';
import { loadSpace } from '../../services/intelligenceService';
import useDashboardLoad from '../dashboard/useDashboardLoad';
import { uiError } from '../../hooks/useMutation';

export function Orbit({ size = 84 }) {
  const { theme } = useFitTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Circle cx="50" cy="50" r="41" fill={theme.primary} opacity={0.09} />
      <G fill="none" strokeWidth={1.6}>
        {Array.from({ length: 11 }, (_, i) => (
          <Ellipse
            key={i}
            cx="50"
            cy="50"
            rx="44"
            ry={14 + i}
            transform={`rotate(${i * 15} 50 50)`}
            stroke={i < 5 ? theme.water : theme.primary}
            opacity={0.45 + i * 0.05}
          />
        ))}
      </G>
      <Circle cx="50" cy="50" r="8" fill={theme.fitness} />
    </Svg>
  );
}

export function Consent({ value, change, label, disabled }) {
  return (
    <Touch
      accessibilityRole="checkbox"
      aria-checked={value}
      accessibilityState={{ checked: value, disabled }}
      accessibilityLabel={label}
      disabled={disabled}
      onPress={() => change(!value)}
      style={row}
    >
      <Icon name={value ? 'checkbox' : 'square-outline'} color={value ? 'fitness' : 'muted'} />
      <T style={{ flex: 1 }} kind="label">
        {label}
      </T>
    </Touch>
  );
}

export function useSpace(photos) {
  const { t } = useLocale();
  const load = useCallback((signal) => loadSpace(photos, signal), [photos]);
  const { data, loading, error, refresh } = useDashboardLoad(load, { retain: true });
  const [issue, warn] = useState('');
  const [busy, wait] = useState(false);
  const lock = useRef(false);
  const focused = useIsFocused();
  const pending = useRef(null);
  const [stage, setStage] = useState('');
  useEffect(() => {
    if (!focused) return;
    const stop = () => pending.current?.abort();
    const listener = AppState.addEventListener('change', (next) => {
      if (next !== 'active') stop();
    });
    return () => {
      listener.remove();
      stop();
    };
  }, [focused]);
  async function run(operation, inference = false) {
    if (lock.current) return;
    lock.current = true;
    wait(true);
    warn('');
    try {
      if (inference && data?.private_mac) {
        pending.current = new AbortController();
        setStage('Envoi sécurisé…');
        await operation({
          signal: pending.current.signal,
          update: (state) => setStage(state === 'queued' ? 'En attente du Mac…' : 'Calcul sur le Mac…'),
        });
      } else await operation();
    } catch (e) {
      if (pending.current?.signal.aborted) {
        warn(t('Suivi interrompu. Réessaie pour retrouver le résultat.'));
        return;
      }
      const labels = {
        400: 'Vérifie les valeurs saisies.',
        409: 'Historique modifié ou limite atteinte. Recharge la liste.',
        413: 'Photo trop volumineuse.',
        422: 'Analyse impossible. Essaie une autre demande ou photo.',
        429: 'Limite de requêtes atteinte. Réessaie plus tard.',
        502: 'Réponse IA inutilisable. Réessaie plus tard.',
        503: 'IA indisponible. Vérifie la configuration serveur.',
        504: 'Le serveur met trop de temps à répondre.',
      };
      warn(
        t(
          e.data?.code === 'request_in_progress'
            ? 'Demande en cours. Réessaie dans un instant.'
            : labels[e.status] || uiError(e),
        ),
      );
      if (!inference && [409, 429, 503].includes(e.status)) refresh();
    } finally {
      if (inference && !pending.current?.signal.aborted) refresh();
      pending.current = null;
      setStage('');
      wait(false);
      lock.current = false;
    }
  }
  return {
    stage: stage ? t(stage) : null,
    data,
    loading,
    error,
    refresh,
    issue,
    warn,
    busy,
    run,
    ready: !loading && !error && data?.configured && data.remaining > 0,
  };
}

export function AIStatus({ space, photos = false }) {
  const { t, number } = useLocale();
  const { theme } = useFitTheme();
  const { loading, error, data, refresh } = space;
  if (loading) return <Skeleton />;
  if (error) return <ErrorState message={t(uiError(error))} retry={refresh} />;
  return (
    <Card gradient={theme.hero}>
      <View style={row}>
        <Orbit />
        <View style={{ flex: 1, gap: 4 }}>
          <T kind="eyebrow" color="water">
            {photos ? 'Vision AI' : 'FitLife AI'}
          </T>
          <T kind="section">{t(photos ? 'Que contient ton assiette ?' : 'Quel est ton objectif ?')}</T>
          {data?.configured && (
            <T kind="small" color="muted">
              {data.provider} ·{' '}
              {t(data.remaining === 1 ? '{n} demande restante' : '{n} demandes restantes', {
                n: number(data.remaining),
              })}
            </T>
          )}
        </View>
      </View>
      {!space.ready && (
        <>
          <T>
            {t(
              data?.private_mac && !data.configured
                ? 'Mac hors ligne. Réessaie pendant une session ouverte.'
                : data?.configured
                  ? 'Limite de requêtes atteinte. Réessaie plus tard.'
                  : 'IA indisponible pour ce compte.',
            )}
          </T>
          <Button label={t('Actualiser')} secondary onPress={refresh} icon="refresh" />
        </>
      )}
    </Card>
  );
}
