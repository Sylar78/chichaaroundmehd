import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BannierePub } from '@/components/BannierePub';
import { CarteLieu } from '@/components/CarteLieu';
import { MessageVide } from '@/components/MessageVide';
import { Pastille } from '@/components/Pastille';
import { useLieux } from '@/hooks/useLieux';
import { useFiltres, type Tri } from '@/state/filtres';
import { colors, font } from '@/theme';

const TRIS: { id: Tri; label: string }[] = [
  { id: 'distance', label: 'Distance' },
  { id: 'note', label: 'Note' },
  { id: 'prix', label: 'Prix' },
];

/** La seule bannière pub de l'app se glisse après le 3e lieu (ou après le dernier s'il y en a moins). */
const POSITION_PUB = 2;

/** Écran 2 : liste triable des lieux. */
export default function EcranListe() {
  const insets = useSafeAreaInsets();
  const { lieux, centre, erreur, nbRecus } = useLieux();
  const { filtres, tri, setTri, zone, setZone } = useFiltres();

  return (
    <FlatList
      data={lieux}
      keyExtractor={(l) => l.id}
      renderItem={({ item, index }) =>
        index === Math.min(POSITION_PUB, lieux.length - 1) ? (
          <View style={styles.avecPub}>
            <CarteLieu lieu={item} />
            <BannierePub />
          </View>
        ) : (
          <CarteLieu lieu={item} />
        )
      }
      style={styles.ecran}
      contentContainerStyle={[styles.contenu, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 120 }]}
      ItemSeparatorComponent={() => <View style={{ height: 20 }} />}
      ListHeaderComponent={
        <View style={styles.entete}>
          <View style={styles.ligne}>
            <View style={{ flexShrink: 1 }}>
              <Text style={styles.sousTitre}>Autour de</Text>
              <Text style={styles.lieu}>{zone ? (zone.nom ?? 'La zone choisie sur la carte') : 'Ma position'}</Text>
              {zone && (
                <Pressable accessibilityRole="button" onPress={() => setZone(null)} hitSlop={8}>
                  <Text style={styles.retourPosition}>Revenir à ma position</Text>
                </Pressable>
              )}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Filtres"
              onPress={() => router.push('/filtres')}
              style={styles.boutonFiltres}>
              <Ionicons name="options-outline" size={20} color={colors.ink} />
            </Pressable>
          </View>
          <Text style={styles.titre} accessibilityRole="header">
            Chichas à proximité
          </Text>
          <View style={styles.tris} accessibilityLabel="Trier par">
            {TRIS.map((t) => (
              <Pastille key={t.id} label={t.label} actif={tri === t.id} onPress={() => setTri(t.id)} />
            ))}
          </View>
        </View>
      }
      ListEmptyComponent={
        <MessageVide
          erreur={erreur}
          nbRecus={nbRecus}
          distanceMaxKm={filtres.distanceMaxKm}
          position={centre}
          dansZone={!!zone}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1, backgroundColor: colors.background },
  contenu: { paddingHorizontal: 16 },
  entete: { gap: 14, marginBottom: 18 },
  ligne: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sousTitre: { fontSize: 13, fontWeight: font.semibold, color: colors.inkMuted },
  lieu: { fontSize: 17, fontWeight: font.bold, color: colors.ink },
  retourPosition: { fontSize: 14, color: colors.ink, textDecorationLine: 'underline', paddingTop: 2 },
  boutonFiltres: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titre: { fontSize: 30, fontWeight: font.heavy, color: colors.ink, letterSpacing: -0.5 },
  tris: { flexDirection: 'row', gap: 8 },
  avecPub: { gap: 20 },
  vide: { fontSize: 15, color: colors.inkMuted, textAlign: 'center', paddingVertical: 40 },
});
