# Installation mobile de FitLife

## Préparer les essais V4

La V3 reste installable avec les liens historiques. Pour V4, privilégier la [compilation locale et la matrice de recette](recette-mobile-v4.md) sur compte fictif. Le fichier APK de développement ARM64 et le binaire de simulateur iOS préparés localement ne sont pas des releases signées de distribution. Ne pas installer le binaire de simulateur sur un iPhone. Le circuit EAS ci-dessous reste soumis à autorisation et à vérification du quota.

Pour le client avec Face ID, utiliser le [guide FitLife Dev](recette-mobile-v4.md). La variante de développement possède un identifiant indépendant. Les commandes ci-dessous décrivent le circuit de prévisualisation historique, distinct du client de développement.

### Prévisualisation interne

Les QR et téléchargements existants correspondent à la V3. Les exports Android et iOS de V4 contiennent le code et les ressources. Ils nécessitent encore une compilation native signée pour être installés.

1. Suivre le [démarrage local](../README.md#installation) puis configurer un serveur [de test HTTPS isolé](vercel.md). Garder l’IA désactivée. Pour la configuration publique Expo, renseigner uniquement l’adresse de l’API de test dans `EXPO_PUBLIC_API_URL`.
2. Utiliser un environnement EAS de test distinct de la diffusion V3 et vérifier sa destination avant la compilation. Le profil `preview` existant peut encore viser la production V3. Prévoir un appareil dédié, car les identifiants d’application sont communs à V3 et V4.
3. Après validation du projet, des quotas, de la signature et des certificats, les commandes ci-dessous servent à produire des builds internes avec le profil [EAS](https://docs.expo.dev/build/internal-distribution/) du dépôt. Ne pas inclure de clé IA dans la configuration mobile.

```bash
npx eas-cli@latest build --platform android --profile preview
npx eas-cli@latest build --platform ios --profile preview
```

4. Installer l’APK sur Android et la version iOS signée sur un appareil enregistré. Vérifier les permissions caméra, galerie et notifications en cas d’accord, de refus et d’annulation. Contrôler l’aperçu sans envoi, le scanner, le changement de langue, le rappel de coucher, la restauration de session, les gestes 3D, les Safe Areas, les lecteurs d’écran et les animations réduites.

### Recette native avant diffusion

Utiliser exclusivement une API de validation. Vérifier signature, profil de provisionnement iOS, appareils autorisés et quotas de build avant toute commande EAS. Les essais de caméra et Face ID demandent un binaire contenant les modules natifs. Conserver le profil de diffusion et les secrets V3 inchangés.

| Parcours | Résultat attendu sur Android et iOS |
| --- | --- |
| Biométrie | Tester appareil sans enrôlement, activation, refus, lancement à froid, annulation puis mot de passe, cinq minutes d’inactivité, nouvel enrôlement, désactivation et déconnexion. Vérifier Face ID, Touch ID ou biométrie Android forte selon le matériel. |
| Huit rappels | Activer, modifier jour et heure, désactiver puis réactiver chaque type. Vérifier le test immédiat, le premier plan, l’arrière-plan, l’application fermée et le redémarrage du téléphone. Contrôler le jour local, le changement de fuseau et l’absence de doublons. |
| Ouverture | Vérifier eau et poids dans Progression, séance dans Fitness, les trois repas dans Nutrition, sommeil et objectifs. Changer de compte et vérifier qu’aucun ancien rappel ne donne accès à ses données. |
| Vision et scanner | Tester caméra, galerie, permissions, refus, retrait, correction et reconnexion, sans envoyer de donnée personnelle aux services gratuits. Vérifier les codes-barres avec et sans réseau. |
| Ergonomie | Tester petit écran, taille du texte, TalkBack, VoiceOver, RTL, thèmes, rotation 3D, gestes, vue 2D, animations réduites et gestion d’une panne réseau. |

Les notifications sont locales. Les jours et heures sont conservés côté Django. L’appareil recalcule les déclenchements au retour au premier plan et après changement de fuseau détecté en activité. Aucun jeton Expo Push n’est nécessaire. Les délais en veille et les restrictions du système doivent être observés sur appareil.

## Installation de la V3 publiée

[← Accueil du projet](../README.md) · [Release v3.0.0](https://github.com/admoujta/fitlife-fitness-nutrition/releases/tag/v3.0.0)

FitLife utilise la même API Django HTTPS pour Android, iOS et Web. Un compte créé sur l’une des plateformes peut être utilisé sur les autres. Ce guide concerne la livraison de test du 20 décembre 2026.

## 1. Choisir sa plateforme

| Plateforme | Fichier ou accès | Prérequis |
| --- | --- | --- |
| Android | [APK signé](https://github.com/admoujta/fitlife-fitness-nutrition/releases/download/v3.0.0/FitLife-v3.0.0.apk) | Téléphone Android compatible, accès Internet |
| iOS | [IPA non signé](https://github.com/admoujta/fitlife-fitness-nutrition/releases/download/v3.0.0/FitLife-v3.0.0-unsigned.ipa) | iPhone compatible (iOS 17.0 minimum pour cette compilation), Mac ou PC, signature Apple valide |
| Web | [FitLife Web](https://admoujta.github.io/fitlife-fitness-nutrition/) | Navigateur et accès Internet |

Le responsable du projet a confirmé le fonctionnement sur téléphone Android et sur iPhone 14. Il n’existe pas de distribution App Store ou TestFlight dans cette livraison.

## 2. Android

1. Télécharge l’APK depuis la release officielle du dépôt.
2. Vérifie son empreinte SHA-256 si possible (voir section 5).
3. Ouvre le fichier téléchargé. Autorise temporairement l’installation d’applications depuis ta source de téléchargement lorsque le système te le demande.
4. Installe puis ouvre FitLife. Après installation, tu peux retirer cette autorisation.
5. Crée un compte de test ou utilise ton compte FitLife de production.

Aucun accès à Expo Go ni à un serveur Django local n’est requis.

## 3. iOS — signature et installation de test

### Option A — partir du fichier IPA

Le fichier de GitHub Releases est volontairement **non signé**. Il ne peut pas être installé directement sur un iPhone depuis Safari ou Fichiers. Chaque testeur doit effectuer la signature adaptée à son appareil.

1. Télécharge l’IPA sur ton ordinateur et vérifie son empreinte avant toute modification.
2. Télécharge [Sideloadly](https://sideloadly.io/) depuis son site officiel, si tu choisis cet outil tiers de signature.
3. Connecte ton iPhone à l’ordinateur et approuve la demande « Trust This Computer? » si elle apparaît.
4. Sélectionne l’appareil et le fichier IPA dans l’outil. Utilise ton propre compte Apple et suis le processus de signature et d’installation. Ne communique jamais ton mot de passe ni tes codes de validation à un autre membre.
5. Si iOS le demande, active **Settings → Privacy & Security → Developer Mode** et termine le redémarrage demandé.
6. Si la confiance envers l’application de développement est requise, consulte **Settings → General → VPN & Device Management** et sélectionne uniquement le profil de ton propre développeur.
7. Ouvre FitLife, connecte-toi et vérifie les données.

Ces menus peuvent varier selon la version d’iOS. L’outil tiers demeure indépendant du projet FitLife. Si tu ne souhaites pas l’utiliser, choisis l’option Xcode ou l’accès Web.

Avec une Apple Personal Team gratuite, les profils de provisionnement expirent après sept jours ; il faut renouveler la signature pour poursuivre les tests. Voir la [comparaison officielle des comptes Apple Developer](https://developer.apple.com/support/compare-memberships/). La compatibilité après signature avec tous les comptes et modèles n’est pas garantie.

### Option B — compiler depuis le code source sur macOS

Installe Xcode et CocoaPods, configure ton compte Apple dans **Xcode → Settings → Accounts**, puis connecte ton iPhone. Depuis la racine du dépôt :

```bash
npm ci
EXPO_PUBLIC_API_URL=https://fitlife-v3-api.vercel.app/api/ npx expo run:ios --device --configuration Release
```

Vérifie dans Xcode que la cible iOS de FitLife est au moins iOS 17.0 et que les paramètres **Signing & Capabilities** utilisent ton équipe Apple et un identifiant d’application que tu peux signer. En cas de besoin, ouvre le workspace iOS généré et ajuste la cible puis sélectionne l’iPhone. Les fichiers natifs générés ou adaptations locales doivent être revus avant leur éventuel commit. Utilise la documentation [Expo – développement sur appareil](https://docs.expo.dev/guides/local-app-development/) et [Apple – mode développeur](https://developer.apple.com/documentation/xcode/enabling-developer-mode-on-a-device).

Pour une distribution officielle plus large, prévoir les certificats, profils et autorisations Apple adaptés à TestFlight ou à l’App Store.

## 4. Tester le fonctionnement

1. Vérifie que [l’API Health](https://fitlife-v3-api.vercel.app/api/health/) répond dans le navigateur du téléphone.
2. Connecte-toi à FitLife.
3. Avec un compte de test, ajoute un repas, enregistre une séance et consulte les objectifs.
4. Vérifie que les mêmes données apparaissent lorsque tu te connectes sur le Web.
5. Teste la caméra et les rappels séparément en accordant les permissions nécessaires.

Les tests matériels détaillés de notifications, caméra et compatibilité multi-appareils restent à compléter.

## 5. Intégrité des fichiers

Télécharge les fichiers d’origine et le [manifeste SHA-256](https://github.com/admoujta/fitlife-fitness-nutrition/releases/download/v3.0.0/SHA256SUMS.txt) dans un même dossier.

**macOS / Linux**

```bash
shasum -a 256 -c SHA256SUMS.txt
```

**Windows PowerShell**

```powershell
Get-FileHash .\FitLife-v3.0.0.apk -Algorithm SHA256
Get-FileHash .\FitLife-v3.0.0-unsigned.ipa -Algorithm SHA256
```

Compare avec les empreintes affichées dans GitHub Releases et le manifeste. L’IPA signé personnellement aura une empreinte différente. Le SHA-256 est un contrôle d’intégrité ; la signature numérique Android ou Apple reste une vérification distincte.

## 6. Dépannage rapide

| Problème | Vérification |
| --- | --- |
| Connexion impossible | Vérifie Internet et l’API Health publique. Si tu as installé le premier APK Expo, remplace-le par l’APK de la release. |
| APK refusé | Vérifie l’intégrité, la compatibilité Android et les éventuelles autorisations d’installation. |
| IPA impossible à ouvrir | Signe et installe depuis l’ordinateur ; le fichier non signé ne s’installe pas directement. |
| Erreur de vérification iOS | Vérifie le certificat, le profil, le compte, l’identifiant d’application, le mode développeur et la cible iOS. |
| App iOS qui cesse de s’ouvrir | Vérifie la validité du profil et renouvelle la signature. |
| Scanner indisponible | Vérifie l’autorisation caméra et essaie la saisie manuelle. |
| API lente au premier accès | Les offres d’hébergement gratuites peuvent nécessiter un délai de démarrage. |

## English — quick start

- **Android:** download the signed APK from the release, verify its checksum, install and sign in.
- **iOS:** download the unsigned IPA to your computer. Sign it with your own Apple development credentials using Xcode (source build) or a trusted signing tool such as Sideloadly. Enable Developer Mode if required. Free personal provisioning expires after seven days. The IPA is not an App Store installer and cannot be installed directly in Safari.
- **Web:** open [FitLife](https://admoujta.github.io/fitlife-fitness-nutrition/) directly.
- All platforms use the production HTTPS endpoint and shared accounts. Physical-device camera and notification testing remains to be completed.

[← Retour au README](../README.md)
