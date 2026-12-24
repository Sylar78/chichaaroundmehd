import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

type Gma = typeof import('react-native-google-mobile-ads');

// Expo Go n'embarque pas le SDK Google Mobile Ads : on ne le charge que dans un vrai build.
const sdkPresent = Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

let gma: Gma | null = null;
if (sdkPresent) {
  try {
    gma = require('react-native-google-mobile-ads') as Gma;
  } catch {
    gma = null;
  }
}

/** Le module publicitaire, ou null quand il n'est pas disponible (Expo Go). */
export const modulePubs = gma;

/**
 * Bloc publicitaire de la bannière de la liste. En développement, et tant que les vrais identifiants
 * ne sont pas déclarés dans EAS, on utilise le bloc de test de Google.
 */
export function idBanniere(): string | null {
  if (!gma) return null;
  const reel = Platform.select({
    ios: process.env.EXPO_PUBLIC_ADMOB_BANNIERE_IOS,
    android: process.env.EXPO_PUBLIC_ADMOB_BANNIERE_ANDROID,
  });
  return __DEV__ || !reel ? gma.TestIds.ADAPTIVE_BANNER : reel;
}

/** Options de requête : uniquement des annonces non personnalisées. */
export const OPTIONS_REQUETE = { requestNonPersonalizedAdsOnly: true } as const;

export type EtatPubs = {
  /** Les pubs peuvent être demandées (consentement recueilli ou non requis, SDK démarré). */
  pret: boolean;
  /** L'utilisateur doit pouvoir revoir ses choix (obligatoire dans l'UE). */
  choixModifiables: boolean;
};

let preparation: Promise<EtatPubs> | null = null;

/**
 * Affiche si besoin l'écran de consentement RGPD de Google (UMP), puis démarre le SDK.
 * Appelé une fois au lancement ; les appels suivants réutilisent le même résultat.
 */
export function preparerPubs(): Promise<EtatPubs> {
  if (!preparation) preparation = preparer();
  return preparation;
}

async function preparer(): Promise<EtatPubs> {
  if (!gma) return { pret: false, choixModifiables: false };
  const { AdsConsent, AdsConsentPrivacyOptionsRequirementStatus } = gma;
  let info;
  try {
    info = await AdsConsent.gatherConsent();
  } catch {
    // Réseau absent ou formulaire indisponible : on reprend le dernier état connu.
    info = await AdsConsent.getConsentInfo().catch(() => null);
  }
  const choixModifiables = info?.privacyOptionsRequirementStatus === AdsConsentPrivacyOptionsRequirementStatus.REQUIRED;
  if (!info?.canRequestAds) return { pret: false, choixModifiables };
  try {
    await gma.default().initialize();
    return { pret: true, choixModifiables };
  } catch {
    return { pret: false, choixModifiables };
  }
}

/** Rouvre le formulaire de confidentialité pour que l'utilisateur change ses choix. */
export async function modifierChoixPubs(): Promise<EtatPubs> {
  if (!gma) return { pret: false, choixModifiables: false };
  const { AdsConsent, AdsConsentPrivacyOptionsRequirementStatus } = gma;
  const info = await AdsConsent.showPrivacyOptionsForm();
  let pret = info.canRequestAds;
  if (pret) {
    try {
      await gma.default().initialize();
    } catch {
      pret = false;
    }
  }
  return {
    pret,
    choixModifiables: info.privacyOptionsRequirementStatus === AdsConsentPrivacyOptionsRequirementStatus.REQUIRED,
  };
}
