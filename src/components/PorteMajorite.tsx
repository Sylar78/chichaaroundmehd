import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AIDE_ARRET, RAPPEL_SANTE } from '@/lib/legal';
import { colors, font, radius } from '@/theme';

import { Bouton } from './Bouton';

const CLE_STOCKAGE = 'chicha:majorite-confirmee';

/**
 * Écran plein qui recouvre l'app tant que la personne n'a pas confirmé avoir 18 ans ou plus.
 * La réponse est gardée sur le téléphone : l'écran n'apparaît qu'au premier lancement.
 * Une réponse « moins de 18 ans » n'est pas gardée, et l'app reste fermée.
 */
export function PorteMajorite() {
  const insets = useSafeAreaInsets();
  // `null` pendant la lecture du stockage : l'écran couvre déjà l'app, sans boutons, pour éviter un flash.
  const [confirmee, setConfirmee] = useState<boolean | null>(null);
  const [mineur, setMineur] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(CLE_STOCKAGE)
      .then((v) => setConfirmee(v === 'oui'))
      .catch(() => setConfirmee(false));
  }, []);

  if (confirmee) return null;

  const confirmer = () => {
    setConfirmee(true);
    AsyncStorage.setItem(CLE_STOCKAGE, 'oui').catch(() => {});
  };

  return (
    <View
      style={[styles.fond, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 24 }]}
      accessibilityViewIsModal>
      {confirmee === false && (
        <>
          <View style={styles.haut}>
            <View style={styles.badge}>
              <Text style={styles.badgeTexte}>18+</Text>
            </View>
            {mineur ? (
              <>
                <Text style={styles.titre} accessibilityRole="header">
                  Réservé aux adultes
                </Text>
                <Text style={styles.texte}>
                  Chicha Around Me est réservée aux personnes de 18 ans ou plus. La vente de produits du tabac, y compris
                  la chicha, est interdite aux mineurs.
                </Text>
                <Text style={styles.texte}>
                  Besoin d’en parler ? Tabac Info Service répond gratuitement au {AIDE_ARRET.telephone}.
                </Text>
              </>
            ) : (
              <>
                <Text style={styles.titre} accessibilityRole="header">
                  Avez-vous 18 ans ou plus ?
                </Text>
                <Text style={styles.texte}>
                  Chicha Around Me présente des bars à chicha. L’app est réservée aux adultes.
                </Text>
              </>
            )}
          </View>

          <View style={styles.bas}>
            <View style={styles.sante}>
              <Ionicons name="warning-outline" size={20} color={colors.ink} />
              <Text style={styles.santeTexte}>{RAPPEL_SANTE}</Text>
            </View>
            {mineur ? (
              <Bouton label="Revenir" variante="doux" onPress={() => setMineur(false)} />
            ) : (
              <>
                <Bouton label="J’ai 18 ans ou plus" onPress={confirmer} />
                <Bouton label="J’ai moins de 18 ans" variante="doux" onPress={() => setMineur(true)} />
              </>
            )}
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fond: {
    position: 'absolute', top: 0, right: 0, bottom: 0, left: 0,
    zIndex: 100,
    backgroundColor: colors.background,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
  },
  haut: { gap: 16 },
  badge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeTexte: { fontSize: 24, fontWeight: font.heavy, color: colors.white },
  titre: { fontSize: 30, fontWeight: font.heavy, color: colors.ink, letterSpacing: -0.5 },
  texte: { fontSize: 16, lineHeight: 23, color: colors.inkMuted },
  bas: { gap: 10 },
  sante: {
    flexDirection: 'row',
    gap: 10,
    padding: 16,
    marginBottom: 6,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceSoft,
  },
  santeTexte: { flex: 1, fontSize: 14, lineHeight: 20, color: colors.ink },
});
