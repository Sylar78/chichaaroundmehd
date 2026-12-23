import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, font } from '@/theme';

type Props = { icone: keyof typeof Ionicons.glyphMap; titre: string; elements: string[]; separateur?: boolean };

/** « Modes de paiement (3) », à déplier pour voir la liste. */
export function Accordeon({ icone, titre, elements, separateur = false }: Props) {
  const [ouvert, setOuvert] = useState(false);
  return (
    <View style={separateur && styles.separateur}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: ouvert }}
        onPress={() => setOuvert(!ouvert)}
        style={styles.entete}>
        <Ionicons name={icone} size={22} color={colors.ink} />
        <Text style={styles.titre}>
          {titre} ({elements.length})
        </Text>
        <Ionicons name={ouvert ? 'chevron-up' : 'chevron-down'} size={20} color={colors.ink} />
      </Pressable>
      {ouvert && (
        <View style={styles.liste}>
          {elements.map((e) => (
            <Text key={e} style={styles.element}>
              {e}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  separateur: { borderTopWidth: 1, borderTopColor: colors.border },
  entete: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 58, paddingHorizontal: 16 },
  titre: { flex: 1, fontSize: 16, fontWeight: font.semibold, color: colors.ink },
  liste: { gap: 8, paddingLeft: 52, paddingRight: 16, paddingBottom: 16 },
  element: { fontSize: 15, color: colors.inkMuted, lineHeight: 21 },
});
