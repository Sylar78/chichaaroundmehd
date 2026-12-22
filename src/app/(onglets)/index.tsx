import { Ionicons } from '@expo/vector-icons';
import { Link, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CarteLieu } from '@/components/CarteLieu';
import { CarteMap } from '@/components/CarteMap';
import { MessageVide } from '@/components/MessageVide';
import { Pastille } from '@/components/Pastille';
import { useLieux } from '@/hooks/useLieux';
import type { Coordonnees } from '@/lib/format';
import { geocoder } from '@/lib/geocodage';
import { useFiltres } from '@/state/filtres';
import { colors, font, radius, shadow } from '@/theme';

/** Écran 1 : carte des lieux autour de l'utilisateur. */
export default function EcranCarte() {
  const insets = useSafeAreaInsets();
  // `zoneVisee` = centre où la carte a été déplacée, en attente d'un appui sur « Rechercher dans cette zone ».
  const [zoneVisee, setZoneVisee] = useState<Coordonnees | null>(null);
  const { lieux, position, centre, erreur, nbRecus, chargement } = useLieux();
  const { filtres, setFiltres, tri, setTri, zone, setZone } = useFiltres();
  const [recherche, setRecherche] = useState('');
  const [selectionId, setSelectionId] = useState<string | null>(null);
  const [recentrerCle, setRecentrerCle] = useState(0);

  const saisie = recherche.trim();
  const visibles = useMemo(() => {
    const cherche = saisie.toLowerCase();
    return lieux.filter((l) => `${l.nom} ${l.adresse} ${l.ville}`.toLowerCase().includes(cherche));
  }, [lieux, saisie]);

  /** Déplace la recherche sur la ville, le quartier ou l'adresse saisie. */
  const chercherEndroit = async () => {
    const nom = saisie;
    if (nom.length < 2) return;
    Keyboard.dismiss();
    try {
      const endroit = await geocoder(nom);
      if (!endroit) {
        Alert.alert('Endroit introuvable', `Aucune ville ni aucun quartier trouvé pour « ${nom} ».`);
        return;
      }
      setZone({ centre: endroit, nom });
      setZoneVisee(null);
      setSelectionId(null);
      setRecherche('');
    } catch (e) {
      Alert.alert('Recherche impossible', (e as Error).message);
    }
  };
  const selection = visibles.find((l) => l.id === selectionId) ?? visibles[0];

  return (
    <View style={styles.ecran}>
      <CarteMap
        lieux={visibles}
        position={position}
        selectionId={selection?.id}
        onSelect={setSelectionId}
        recentrerCle={recentrerCle}
        cible={zone?.nom ? zone.centre : undefined}
        onZoneDeplacee={setZoneVisee}
      />

      <View style={[styles.haut, { top: insets.top + 8 }]}>
        <View style={styles.recherche}>
          <Ionicons name="search" size={20} color={colors.ink} />
          <TextInput
            value={recherche}
            onChangeText={setRecherche}
            placeholder="Un lieu, une ville, un quartier"
            placeholderTextColor={colors.inkMuted}
            style={styles.champ}
            accessibilityLabel="Rechercher un lieu, une ville ou un quartier"
            returnKeyType="search"
            // Un nom de chicha trouvé filtre la liste ; sinon la saisie est traitée comme un endroit.
            onSubmitEditing={() => visibles.length === 0 && chercherEndroit()}
          />
          {recherche !== '' && (
            <Pressable accessibilityRole="button" accessibilityLabel="Effacer" hitSlop={12} onPress={() => setRecherche('')}>
              <Ionicons name="close-circle" size={20} color={colors.inkMuted} />
            </Pressable>
          )}
        </View>
        {saisie.length >= 2 && (
          <Pressable accessibilityRole="button" onPress={chercherEndroit} style={styles.suggestion}>
            <Ionicons name="location-outline" size={18} color={colors.accent} />
            <Text style={styles.texteZone} numberOfLines={1}>
              Chercher autour de « {saisie} »
            </Text>
          </Pressable>
        )}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pastilles}>
          <Pastille label="Filtres" actif onPress={() => router.push('/filtres')} />
          <Pastille
            label="Ouvert"
            flottante
            actif={filtres.ouvertMaintenant}
            onPress={() => setFiltres({ ...filtres, ouvertMaintenant: !filtres.ouvertMaintenant })}
          />
          <Pastille label="Les mieux notés" flottante actif={tri === 'note'} onPress={() => setTri(tri === 'note' ? 'distance' : 'note')} />
          <Pastille label="Prix" flottante actif={tri === 'prix'} onPress={() => setTri(tri === 'prix' ? 'distance' : 'prix')} />
        </ScrollView>
      </View>

      {zoneVisee && saisie.length < 2 && (
        <View style={[styles.zone, { top: insets.top + 124 }]} pointerEvents="box-none">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Rechercher dans cette zone"
            onPress={() => {
              setZone({ centre: zoneVisee });
              setZoneVisee(null);
              setSelectionId(null);
            }}
            style={styles.boutonZone}>
            <Ionicons name="search" size={16} color={colors.accent} />
            <Text style={styles.texteZone}>Rechercher dans cette zone</Text>
          </Pressable>
        </View>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Me recentrer"
        onPress={() => {
          // Revenir à sa position, c'est aussi chercher de nouveau autour de soi.
          setZone(null);
          setZoneVisee(null);
          setRecentrerCle((c) => c + 1);
        }}
        style={styles.recentrer}>
        <Ionicons name="navigate-outline" size={22} color={colors.ink} />
      </Pressable>

      <View style={[styles.panneau, { paddingBottom: insets.bottom + 96 }]}>
        <View style={styles.poignee} />
        <View style={styles.enTete}>
          <Text style={styles.titre} accessibilityRole="header" numberOfLines={1}>
            {chargement
              ? 'Recherche…'
              : `${visibles.length} lieu${visibles.length > 1 ? 'x' : ''} ${zone?.nom ? `près de ${zone.nom}` : zone ? 'dans cette zone' : 'à proximité'}`}
          </Text>
          <Link href="/liste" style={styles.lien}>
            Tout voir
          </Link>
        </View>
        {selection ? (
          <CarteLieu lieu={selection} variante="compacte" />
        ) : (
          <MessageVide erreur={erreur} nbRecus={nbRecus} distanceMaxKm={filtres.distanceMaxKm} position={centre} dansZone={!!zone} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1, backgroundColor: colors.map },
  haut: { position: 'absolute', left: 16, right: 16, gap: 10 },
  recherche: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 52,
    paddingHorizontal: 18,
    borderRadius: 26,
    backgroundColor: colors.white,
    ...shadow.soft,
  },
  champ: { flex: 1, fontSize: 16, color: colors.ink },
  pastilles: { gap: 8, paddingVertical: 4 },
  suggestion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: 22,
    backgroundColor: colors.white,
    ...shadow.soft,
  },
  zone: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  boutonZone: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 22,
    backgroundColor: colors.white,
    ...shadow.soft,
  },
  texteZone: { flexShrink: 1, fontSize: 15, fontWeight: font.semibold, color: colors.accent },
  recentrer: {
    position: 'absolute',
    right: 16,
    bottom: 330,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.soft,
  },
  panneau: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 10,
    paddingHorizontal: 16,
    gap: 12,
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    ...shadow.floating,
  },
  poignee: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.border },
  enTete: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 },
  titre: { flexShrink: 1, fontSize: 20, fontWeight: font.heavy, color: colors.ink },
  lien: { fontSize: 14, fontWeight: font.semibold, color: colors.ink, textDecorationLine: 'underline' },
  vide: { fontSize: 15, color: colors.inkMuted, paddingVertical: 24, textAlign: 'center' },
});
