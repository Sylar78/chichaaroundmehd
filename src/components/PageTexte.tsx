import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, font } from '@/theme';

import { EnTeteEcran } from './EnTeteEcran';

export type Section = { titre: string; paragraphes: string[] };

/** Écran de texte long (confidentialité, mentions légales, aide) : grand titre, sections, contenu libre en bas. */
export function PageTexte({
  titre,
  intro,
  sections,
  children,
}: {
  titre: string;
  intro?: string;
  sections: Section[];
  children?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.ecran}>
      <EnTeteEcran titre={titre} />
      <ScrollView contentContainerStyle={[styles.contenu, { paddingBottom: insets.bottom + 32 }]}>
        {intro && <Text style={styles.intro}>{intro}</Text>}
        {sections.map((s) => (
          <View key={s.titre} style={styles.section}>
            <Text style={styles.sousTitre} accessibilityRole="header">
              {s.titre}
            </Text>
            {s.paragraphes.map((p, i) => (
              <Text key={i} style={styles.paragraphe}>
                {p}
              </Text>
            ))}
          </View>
        ))}
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1, backgroundColor: colors.background },
  contenu: { paddingHorizontal: 16, gap: 22 },
  intro: { fontSize: 15, lineHeight: 22, color: colors.inkMuted },
  section: { gap: 8 },
  sousTitre: { fontSize: 18, fontWeight: font.bold, color: colors.ink },
  paragraphe: { fontSize: 15, lineHeight: 22, color: colors.ink },
});
