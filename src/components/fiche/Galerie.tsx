import { Image, ScrollView, StyleSheet, View } from 'react-native';

import { colors, radius } from '@/theme';

const HAUTEUR = 232;
const ECART = 10;

/** Une grande photo, puis des colonnes de deux, à faire défiler horizontalement. */
export function Galerie({ photos }: { photos: string[] }) {
  const [premiere, ...reste] = photos;
  const colonnes = Array.from({ length: Math.ceil(reste.length / 2) }, (_, i) => reste.slice(i * 2, i * 2 + 2));
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bande} contentContainerStyle={styles.contenu}>
      <Image source={{ uri: premiere }} style={styles.grande} accessibilityLabel="Photo du lieu" />
      {colonnes.map((colonne) => (
        <View key={colonne[0]} style={{ gap: ECART }}>
          {colonne.map((uri) => (
            <Image
              key={uri}
              source={{ uri }}
              style={[styles.petite, colonne.length === 1 && { height: HAUTEUR }]}
              accessibilityLabel="Photo du lieu"
            />
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // La bande va d'un bord à l'autre de l'écran, malgré la marge de la fiche.
  bande: { marginHorizontal: -16 },
  contenu: { paddingHorizontal: 16, gap: ECART },
  grande: { width: 260, height: HAUTEUR, borderRadius: radius.lg, backgroundColor: colors.surface },
  petite: { width: 124, height: (HAUTEUR - ECART) / 2, borderRadius: radius.lg, backgroundColor: colors.surface },
});
