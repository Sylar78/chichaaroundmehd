import { Image, StyleSheet, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

import type { Coordonnees } from '@/lib/format';
import { colors, radius } from '@/theme';

/** Aperçu fixe de l'emplacement d'un lieu. La version web est dans MiniCarte.web.tsx. */
export function MiniCarte({ position }: { position: Coordonnees }) {
  const centre = { latitude: position.latitude, longitude: position.longitude };
  return (
    // Les gestes traversent la carte : elle ne bloque pas le défilement de la fiche.
    <View style={styles.cadre} pointerEvents="none" accessibilityElementsHidden>
      <MapView
        style={StyleSheet.absoluteFill}
        initialRegion={{ ...centre, latitudeDelta: 0.006, longitudeDelta: 0.006 }}
        scrollEnabled={false}
        zoomEnabled={false}
        rotateEnabled={false}
        pitchEnabled={false}>
        <Marker coordinate={centre}>
          <View style={styles.marqueur}>
            <Image source={require('../../../assets/marqueur-chicha.png')} style={styles.icone} />
          </View>
        </Marker>
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  cadre: { height: 180, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.map },
  marqueur: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 3,
    borderColor: colors.white,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icone: { width: 26, height: 26 },
});
