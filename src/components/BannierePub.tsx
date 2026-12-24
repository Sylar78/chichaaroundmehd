import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { idBanniere, modulePubs, OPTIONS_REQUETE } from '@/lib/pubs';
import { usePubs } from '@/state/pubs';
import { colors, font, radius } from '@/theme';

/**
 * Petite bannière AdMob glissée dans la liste des lieux. Elle reste invisible tant que le
 * consentement n'est pas réglé, et disparaît sans laisser de trou si aucune pub n'est servie.
 */
export function BannierePub() {
  const { pret } = usePubs();
  const [chargee, setChargee] = useState(false);
  const [echec, setEchec] = useState(false);
  const unitId = idBanniere();

  if (!pret || !modulePubs || !unitId || echec) return null;
  const { BannerAd, BannerAdSize } = modulePubs;

  return (
    <View style={[styles.cadre, !chargee && styles.masque]} accessibilityLabel="Publicité">
      {chargee && <Text style={styles.mention}>Publicité</Text>}
      <BannerAd
        unitId={unitId}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        requestOptions={OPTIONS_REQUETE}
        onAdLoaded={() => setChargee(true)}
        onAdFailedToLoad={() => setEchec(true)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  cadre: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSoft,
    overflow: 'hidden',
  },
  // Avant le chargement, la bannière occupe zéro hauteur pour ne pas faire sauter la liste.
  masque: { height: 0, paddingVertical: 0, opacity: 0 },
  mention: { fontSize: 11, fontWeight: font.semibold, color: colors.inkMuted, letterSpacing: 0.3 },
});
