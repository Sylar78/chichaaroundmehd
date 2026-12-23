import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors, font } from '@/theme';

export const HAUTEUR_ONGLETS = 52;

type Props<T extends string> = {
  onglets: readonly { id: T; label: string }[];
  actif: T;
  onChoisir: (id: T) => void;
};

/** Barre d'onglets de la fiche : elle reste en haut de l'écran et mène à chaque partie de la page. */
export function Onglets<T extends string>({ onglets, actif, onChoisir }: Props<T>) {
  const bande = useRef<ScrollView>(null);
  const positions = useRef<Partial<Record<T, number>>>({});

  // L'onglet actif reste visible quand la barre est plus large que l'écran.
  useEffect(() => {
    bande.current?.scrollTo({ x: Math.max(0, (positions.current[actif] ?? 0) - 40), animated: true });
  }, [actif]);

  return (
    <View style={styles.barre}>
      <ScrollView ref={bande} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.contenu}>
        {onglets.map((o) => {
          const courant = o.id === actif;
          return (
            <Pressable
              key={o.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: courant }}
              onLayout={(e) => {
                positions.current[o.id] = e.nativeEvent.layout.x;
              }}
              onPress={() => onChoisir(o.id)}
              style={[styles.onglet, courant && styles.actif]}>
              <Text style={[styles.texte, courant && styles.texteActif]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  barre: {
    height: HAUTEUR_ONGLETS,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  contenu: { flexGrow: 1, justifyContent: 'space-between', paddingHorizontal: 8 },
  onglet: {
    height: HAUTEUR_ONGLETS - 1,
    paddingHorizontal: 12,
    justifyContent: 'center',
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  actif: { borderBottomColor: colors.ink },
  texte: { fontSize: 16, fontWeight: font.medium, color: colors.inkMuted },
  texteActif: { fontWeight: font.heavy, color: colors.ink },
});
