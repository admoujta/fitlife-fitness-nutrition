import { useLocale } from '../i18n';
import { router } from 'expo-router';
import { AccountPage } from '../components/account/AccountUI';
import { Button, T } from '../components/ui';
import { useAuth } from '../context/AuthContext';

export default function NotFoundScreen() {
  const { t } = useLocale();
  const { status } = useAuth();
  return (
    <AccountPage>
      <T kind="eyebrow" color="primary">
        {t('ERREUR 404')}
      </T>
      <T kind="title">{t('Page introuvable')}</T>
      <T color="muted">{t('Vérifie le lien ou retourne à l’accueil de FitLife.')}</T>
      <Button
        label={t('Retour à l’accueil')}
        onPress={() => router.replace(status === 'member' ? '/accueil' : '/')}
      />
    </AccountPage>
  );
}
