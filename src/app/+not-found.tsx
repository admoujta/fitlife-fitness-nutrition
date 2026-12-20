import { router } from 'expo-router';
import { AccountPage } from '../components/account/AccountUI';
import { Button, T } from '../components/ui';
import { useAuth } from '../context/AuthContext';

export default function NotFoundScreen() {
  const { status } = useAuth();
  return (
    <AccountPage>
      <T kind="eyebrow" color="primary">
        ERREUR 404
      </T>
      <T kind="title">Page introuvable</T>
      <T color="muted">Vérifie le lien ou retourne à l’accueil de FitLife.</T>
      <Button
        label="Retour à l’accueil"
        onPress={() => router.replace(status === 'member' ? '/accueil' : '/')}
      />
    </AccountPage>
  );
}
