import { Image, StyleSheet, View } from 'react-native';

import type { Coordonnees } from '@/lib/format';
import { colors, radius } from '@/theme';

/** Version web : `react-native-maps` n'existe que sur iOS et Android, on montre seulement le repère. */
export function MiniCarte(_: { position: Coordonnees }) {
  return (
    <View style={styles.cadre}>
      <View style={styles.marqueur}>
        <Image source={require('../../../assets/marqueur-chicha.png')} style={{ width: 26, height: 26 }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cadre: {
    height: 180,
    borderRadius: radius.lg,
    backgroundColor: colors.map,
    alignItems: 'center',
    justifyContent: 'center',
  },
  marqueur: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
