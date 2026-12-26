import { randomUUID } from 'expo-crypto';
import React, { useState } from 'react';
import { Image } from 'react-native';
import { Link } from 'expo-router';
import { Button, Card, T } from '../../components/ui';
import { useLocale } from '../../i18n';
import { useFitTheme } from '../../context/ThemeContext';
import { demoVision, getDemoPhoto } from '../../services/intelligenceService';
import { Consent } from './Space';

function Notice({ photo = false, checked, change, busy }) {
  const { t } = useLocale();
  return (
    <>
      <T kind="small" color="muted">
        {t(
          'FitLife conserve les résultats. Google peut utiliser les échanges pour améliorer ses services et les faire examiner par des personnes.',
        )}
      </T>
      <Consent
        value={checked}
        change={change}
        disabled={busy}
        label={t(
          photo
            ? 'Je suis majeur et j’autorise Google à analyser cette photo publique.'
            : 'Je suis majeur et j’autorise Google à traiter ces questions de démonstration.',
        )}
      />
    </>
  );
}

export function DemoCoach({ space, send }) {
  const { lang, t } = useLocale();
  const [selected, select] = useState(null);
  const [checked, change] = useState(false);
  const { ready, busy, data } = space;
  return (
    <Card>
      <T kind="section">{t('Démo gratuite · Google Gemini')}</T>
      <T>
        {t(
          'Choisis une question fictive. Seules les questions prédéfinies sont transmises, sans profil sportif.',
        )}
      </T>
      {Object.entries(data.prompts).map(([id, text]) => (
        <Button
          key={id}
          label={text[lang]}
          icon={selected === id ? 'checkmark-circle' : 'chatbubble-outline'}
          secondary={selected !== id}
          disabled={busy}
          onPress={() => {
            select(id);
            change(false);
          }}
        />
      ))}
      <Notice checked={checked} change={change} busy={busy} />
      <Button
        label={t('Envoyer')}
        icon="send"
        busy={busy}
        disabled={!ready || !checked || !selected}
        onPress={() => send(selected, checked)}
      />
    </Card>
  );
}

export function DemoPhoto({ space, open }) {
  const { t, lang } = useLocale();
  const { theme } = useFitTheme();
  const [preview, setPreview] = useState(null);
  const [checked, change] = useState(false);
  const { ready, busy, run } = space;
  const [requestId] = useState(() => randomUUID());
  return (
    <Card>
      <T kind="section">{t('Démo gratuite · Google Gemini')}</T>
      <T>{t('Seule la photo publique de démonstration peut être envoyée.')}</T>
      {!preview ? (
        <Button
          label={t('Voir la photo de démonstration')}
          icon="image-outline"
          busy={busy}
          onPress={() => run(async () => setPreview(await getDemoPhoto()))}
        />
      ) : (
        <>
          <Image
            accessibilityLabel={t('Aperçu local')}
            source={{ uri: 'data:image/jpeg;base64,' + preview }}
            resizeMode="contain"
            style={{ width: '100%', height: 200, borderRadius: 18 }}
          />
          <T kind="small" color="muted">
            {t('Photo publique redimensionnée')}
          </T>
          <Link href="https://commons.wikimedia.org/wiki/File:Red_Apple.jpg" style={{ color: theme.primary }}>
            Red Apple · Abhijit Tembhekar
          </Link>
          <Link href="https://creativecommons.org/licenses/by/2.0/" style={{ color: theme.primary }}>
            CC BY 2.0
          </Link>
          <Notice photo checked={checked} change={change} busy={busy} />
          <Button
            label={t('Analyser')}
            icon="sparkles"
            busy={busy}
            disabled={!ready || !checked}
            onPress={() =>
              run(async () => {
                if (!ready || !checked) return;
                open(await demoVision(lang, checked, requestId));
              }, true)
            }
          />
        </>
      )}
    </Card>
  );
}
