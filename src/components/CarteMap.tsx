import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, type Region } from 'react-native-maps';

import { POSITION_PAR_DEFAUT } from '@/hooks/usePosition';
import type { Coordonnees } from '@/lib/format';
import { regionPour, regrouper } from '@/lib/grappes';
import { colors, font } from '@/theme';
import type { Lieu } from '@/types';

export type CarteMapProps = {
  lieux: Lieu[];
  position: Coordonnees;
  selectionId?: string;
  onSelect: (id: string) => void;
  /** Incrémenté pour demander de recentrer la carte sur `position`. */
  recentrerCle: number;
  /** Quand elle change, la carte s'y déplace (recherche d'une ville ou d'un quartier). */
  cible?: Coordonnees;
  /** Appelé quand l'utilisateur a fini de déplacer ou de zoomer la carte, avec le nouveau centre. */
  onZoneDeplacee?: (centre: Coordonnees) => void;
};

const DELTA = 0.03;
const regionAutour = (c: Coordonnees): Region => ({ ...c, latitudeDelta: DELTA, longitudeDelta: DELTA });

/** Carte native (Apple Maps sur iOS, Google Maps sur Android). La version web est dans CarteMap.web.tsx. */
export function CarteMap({ lieux, position, selectionId, onSelect, recentrerCle, cible, onZoneDeplacee }: CarteMapProps) {
  const carte = useRef<MapView>(null);
  const [region, setRegion] = useState<Region>(() => regionAutour(cible ?? position));
  // Vrai dès que la carte montre un endroit voulu : la première position GPS ne doit plus la déplacer.
  const placee = useRef(position !== POSITION_PAR_DEFAUT || !!cible);
  const groupes = useMemo(
    () => regrouper(lieux, region.latitudeDelta, region.longitudeDelta),
    [lieux, region.latitudeDelta, region.longitudeDelta],
  );

  const aller = (r: Region) => carte.current?.animateToRegion(r, 400);

  // La position GPS arrive après l'affichage : la carte, ouverte sur la position par défaut, la rejoint une fois.
  useEffect(() => {
    if (placee.current || position === POSITION_PAR_DEFAUT) return;
    placee.current = true;
    aller(regionAutour(position));
  }, [position]);

  useEffect(() => {
    if (!cible) return;
    placee.current = true;
    aller(regionAutour(cible));
  }, [cible]);

  useEffect(() => {
    if (recentrerCle > 0) aller(regionAutour(position));
    // On ne recentre que sur demande, pas à chaque changement de position.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recentrerCle]);

  return (
    <MapView
      ref={carte}
      style={StyleSheet.absoluteFill}
      initialRegion={region}
      showsUserLocation
      showsMyLocationButton={false}
      // `isGesture` distingue le doigt de l'utilisateur d'un mouvement programmé (recentrage, région initiale).
      onRegionChangeComplete={(nouvelle, details) => {
        setRegion(nouvelle);
        if (!details?.isGesture) return;
        placee.current = true;
        onZoneDeplacee?.({ latitude: nouvelle.latitude, longitude: nouvelle.longitude });
      }}>
      {groupes.map((g) => {
        const actif = g.lieux.some((l) => l.id === selectionId);
        const seul = g.lieux.length === 1 ? g.lieux[0] : null;
        return (
          <Repere
            // Le marqueur n'est redessiné que s'il change d'identité : la sélection en fait partie.
            key={`${g.cle}:${actif}`}
            coordonnees={{ latitude: g.latitude, longitude: g.longitude }}
            nombre={g.lieux.length}
            titre={seul?.nom}
            actif={actif}
            onPress={() => (seul ? onSelect(seul.id) : aller(regionPour(g.lieux)))}
          />
        );
      })}
    </MapView>
  );
}

type RepereProps = {
  coordonnees: Coordonnees;
  nombre: number;
  titre?: string;
  actif: boolean;
  onPress: () => void;
};

/** Un lieu (icône chicha) ou un groupe de lieux (leur nombre). */
function Repere({ coordonnees, nombre, titre, actif, onPress }: RepereProps) {
  // La carte fige l'image du marqueur : il faut attendre que l'icône soit chargée.
  const [pret, setPret] = useState(nombre > 1);
  return (
    <Marker coordinate={coordonnees} title={titre} onPress={onPress} tracksViewChanges={!pret}>
      <View style={[styles.marqueur, { backgroundColor: actif ? colors.accent : colors.ink }, actif && styles.actif]}>
        {nombre > 1 ? (
          <Text style={styles.nombre}>{nombre}</Text>
        ) : (
          <Image source={require('../../assets/marqueur-chicha.png')} style={styles.icone} onLoadEnd={() => setPret(true)} />
        )}
      </View>
    </Marker>
  );
}

const styles = StyleSheet.create({
  marqueur: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actif: { transform: [{ scale: 1.15 }] },
  icone: { width: 24, height: 24 },
  nombre: { fontSize: 15, fontWeight: font.heavy, color: colors.white },
});
