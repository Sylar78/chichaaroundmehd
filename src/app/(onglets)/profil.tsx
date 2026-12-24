import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bouton } from '@/components/Bouton';
import { supprimerMonCompte } from '@/lib/donnees';
import { supabase } from '@/lib/supabase';
import { useFavoris } from '@/state/favoris';
import { usePubs } from '@/state/pubs';
import { useSession } from '@/state/session';
import { colors, font, radius } from '@/theme';

const REGLAGES: { label: string; icone: keyof typeof Ionicons.glyphMap; route: Href }[] = [
  { label: 'Confidentialité', icone: 'lock-closed-outline', route: '/infos/confidentialite' },
  { label: 'Aide', icone: 'help-circle-outline', route: '/infos/aide' },
  { label: 'À propos et mentions légales', icone: 'information-circle-outline', route: '/infos/mentions-legales' },
];

/** Écran 6 : profil, favoris et réglages. */
export default function EcranProfil() {
  const insets = useSafeAreaInsets();
  const { favoris, viderFavoris } = useFavoris();
  const { session, estModerateur } = useSession();
  const { choixModifiables, modifierChoix } = usePubs();
  const email = session?.user.email ?? null;
  const [suppression, setSuppression] = useState(false);

  const supprimer = async (userId: string) => {
    setSuppression(true);
    try {
      await supprimerMonCompte(userId);
      viderFavoris();
      Alert.alert('Compte supprimé', 'Votre compte et vos données ont été effacés.');
    } catch (e) {
      Alert.alert('Suppression impossible', (e as Error).message);
    } finally {
      setSuppression(false);
    }
  };

  const confirmerSuppression = () => {
    const userId = session?.user.id;
    if (!userId) return;
    Alert.alert(
      'Supprimer votre compte ?',
      'Votre compte, vos avis, vos photos et vos favoris seront effacés. Cette action est définitive.',
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Supprimer', style: 'destructive', onPress: () => supprimer(userId) },
      ],
    );
  };

  return (
    <ScrollView
      style={styles.ecran}
      contentContainerStyle={[styles.contenu, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 120 }]}>
      <View style={styles.entete}>
        <Text style={styles.titre} accessibilityRole="header" numberOfLines={1}>
          {email ?? 'Mon profil'}
        </Text>
        <View style={styles.avatar}>
          <Ionicons name="person-outline" size={28} color={colors.inkMuted} />
        </View>
      </View>

      {!email && (
        <View style={styles.encart}>
          <Text style={styles.encartTexte}>Connectez-vous pour enregistrer vos favoris et publier des avis.</Text>
          <Bouton label="Se connecter" onPress={() => router.push('/connexion')} />
        </View>
      )}

      <View style={styles.tuiles}>
        <Pressable accessibilityRole="button" onPress={() => router.push('/favoris')} style={styles.tuile}>
          <Ionicons name="heart-outline" size={24} color={colors.ink} />
          <Text style={styles.tuileTitre}>Favoris</Text>
          <Text style={styles.tuileSous}>
            {favoris.length} lieu{favoris.length > 1 ? 'x' : ''}
          </Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.push('/mes-avis')} style={styles.tuile}>
          <Ionicons name="star-outline" size={24} color={colors.ink} />
          <Text style={styles.tuileTitre}>Mes avis</Text>
          <Text style={styles.tuileSous}>Suivre leur vérification</Text>
        </Pressable>
      </View>

      <View>
        {estModerateur && (
          <Pressable accessibilityRole="button" style={styles.ligne} onPress={() => router.push('/moderation')}>
            <Ionicons name="shield-checkmark-outline" size={22} color={colors.ink} />
            <Text style={styles.ligneTexte}>Modération</Text>
          </Pressable>
        )}
        {REGLAGES.map((r) => (
          <Pressable key={r.label} accessibilityRole="button" style={styles.ligne} onPress={() => router.push(r.route)}>
            <Ionicons name={r.icone} size={22} color={colors.ink} />
            <Text style={styles.ligneTexte}>{r.label}</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.inkMuted} style={styles.chevron} />
          </Pressable>
        ))}
        {choixModifiables && (
          <Pressable accessibilityRole="button" style={styles.ligne} onPress={modifierChoix}>
            <Ionicons name="megaphone-outline" size={22} color={colors.ink} />
            <Text style={styles.ligneTexte}>Choix publicitaires (RGPD)</Text>
          </Pressable>
        )}
        {email && (
          <Pressable accessibilityRole="button" style={styles.ligne} onPress={() => supabase?.auth.signOut()}>
            <Ionicons name="log-out-outline" size={22} color={colors.danger} />
            <Text style={[styles.ligneTexte, { color: colors.danger, fontWeight: font.semibold }]}>Se déconnecter</Text>
          </Pressable>
        )}
        {email && (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: suppression }}
            disabled={suppression}
            style={styles.ligne}
            onPress={confirmerSuppression}>
            <Ionicons name="trash-outline" size={22} color={colors.danger} />
            <Text style={[styles.ligneTexte, { color: colors.danger }]}>
              {suppression ? 'Suppression…' : 'Supprimer mon compte'}
            </Text>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1, backgroundColor: colors.background },
  contenu: { paddingHorizontal: 16, gap: 24 },
  entete: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  titre: { flexShrink: 1, fontSize: 30, fontWeight: font.heavy, color: colors.ink, letterSpacing: -0.5 },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#E4E4E4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  encart: { gap: 12, padding: 16, borderRadius: radius.lg, backgroundColor: colors.surfaceSoft },
  encartTexte: { fontSize: 15, color: colors.ink, lineHeight: 21 },
  tuiles: { flexDirection: 'row', gap: 10 },
  tuile: { flex: 1, gap: 8, padding: 16, borderRadius: radius.lg, backgroundColor: colors.surface },
  tuileTitre: { fontSize: 16, fontWeight: font.bold, color: colors.ink },
  tuileSous: { fontSize: 13, color: colors.inkMuted },
  ligne: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 56,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  ligneTexte: { fontSize: 16, color: colors.ink },
  chevron: { marginLeft: 'auto' },
});
