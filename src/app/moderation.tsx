import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bouton } from '@/components/Bouton';
import { CarteAvis } from '@/components/CarteAvis';
import { EnTeteEcran } from '@/components/EnTeteEcran';
import { Pastille } from '@/components/Pastille';
import {
  changerStatutAvis,
  chargerAvisAModerer,
  chargerPropositions,
  traiterProposition,
  type AvisAModerer,
  type Proposition,
} from '@/lib/donnees';
import { resumeProposition } from '@/lib/fiche';
import { useSession } from '@/state/session';
import { colors, font, radius } from '@/theme';

const date = (iso: string) => new Date(iso).toLocaleDateString('fr-FR');

function sousTitre(a: AvisAModerer): string {
  const depuis = a.auteur_depuis ? ` (compte du ${date(a.auteur_depuis)})` : '';
  return `${a.auteur}${depuis} · avis du ${date(a.cree_le)}`;
}

function resumeSignalements(a: AvisAModerer): string {
  const faux = a.motifs.filter((m) => m === 'faux_avis').length;
  const inapproprie = a.motifs.length - faux;
  const details = [faux && `faux avis : ${faux}`, inapproprie && `contenu inapproprié : ${inapproprie}`].filter(Boolean);
  const etat = a.statut === 'publie' ? 'encore en ligne' : 'masqué';
  return `${a.signalements} signalement${a.signalements > 1 ? 's' : ''}, ${etat}${details.length ? ` (${details.join(', ')})` : ''}`;
}

/** Une file de modération : chargement, puis retrait de chaque élément une fois traité. */
function useFile<T extends { id: string }>(charger: () => Promise<T[]>, actif: boolean) {
  const [elements, setElements] = useState<T[] | null>(null);
  const [enCours, setEnCours] = useState<string | null>(null);

  const recharger = useCallback(() => {
    charger()
      .then(setElements)
      .catch((e: Error) => {
        setElements([]);
        Alert.alert('Chargement impossible', e.message);
      });
  }, [charger]);

  useEffect(() => {
    if (actif) recharger();
    else setElements([]);
  }, [actif, recharger]);

  const traiter = async (id: string, action: () => Promise<void>) => {
    setEnCours(id);
    try {
      await action();
      setElements((liste) => liste?.filter((x) => x.id !== id) ?? null);
    } catch (e) {
      Alert.alert('Action impossible', (e as Error).message);
    } finally {
      setEnCours(null);
    }
  };

  return { elements, enCours, recharger, traiter };
}

/** Avis en attente ou signalés, et fiches complétées par les membres. Réservé aux modérateurs (garanti par la RLS). */
export default function EcranModeration() {
  const insets = useSafeAreaInsets();
  const { estModerateur } = useSession();
  const [onglet, setOnglet] = useState<'avis' | 'fiches'>('avis');
  const avis = useFile(chargerAvisAModerer, estModerateur);
  const fiches = useFile(chargerPropositions, estModerateur);
  const file = onglet === 'avis' ? avis : fiches;

  const actions = (id: string, publier: () => Promise<void>, refuser: () => Promise<void>) => (
    <View style={styles.actions}>
      <Bouton
        label="Publier"
        desactive={file.enCours === id}
        onPress={() => file.traiter(id, publier)}
        style={styles.action}
      />
      <Bouton
        label="Refuser"
        variante="doux"
        desactive={file.enCours === id}
        onPress={() => file.traiter(id, refuser)}
        style={styles.action}
      />
    </View>
  );

  const carteAvis = (a: AvisAModerer) => (
    <CarteAvis
      titre={a.nom_lieu}
      sousTitre={sousTitre(a)}
      photoUrl={a.photo_url}
      note={a.note}
      commentaire={a.commentaire}>
      {a.signalements > 0 && <Text style={styles.alerte}>{resumeSignalements(a)}</Text>}
      {actions(
        a.id,
        () => changerStatutAvis(a.id, 'publie'),
        () => changerStatutAvis(a.id, 'rejete'),
      )}
    </CarteAvis>
  );

  const carteFiche = (p: Proposition) => (
    <View style={styles.carte}>
      <Text style={styles.titre}>{p.nom_lieu}</Text>
      <Text style={styles.muet}>
        {p.auteur} · {date(p.cree_le)}
      </Text>
      {resumeProposition(p.donnees).map((ligne) => (
        <Text key={ligne} style={styles.texte}>
          {ligne}
        </Text>
      ))}
      {p.photo_url && <Image source={{ uri: p.photo_url }} style={styles.photo} accessibilityLabel="Photo proposée" />}
      {actions(
        p.id,
        () => traiterProposition(p, true),
        () => traiterProposition(p, false),
      )}
    </View>
  );

  const compte = (n: number | undefined) => (n ? ` (${n})` : '');

  return (
    <View style={styles.ecran}>
      <EnTeteEcran titre="Modération" />
      <View style={styles.onglets}>
        <Pastille label={`Avis${compte(avis.elements?.length)}`} actif={onglet === 'avis'} onPress={() => setOnglet('avis')} />
        <Pastille
          label={`Fiches${compte(fiches.elements?.length)}`}
          actif={onglet === 'fiches'}
          onPress={() => setOnglet('fiches')}
        />
      </View>
      {file.elements === null ? (
        <ActivityIndicator color={colors.ink} style={{ marginTop: 40 }} />
      ) : (
        <FlatList<AvisAModerer | Proposition>
          data={file.elements}
          keyExtractor={(e) => e.id}
          onRefresh={file.recharger}
          refreshing={false}
          renderItem={({ item }) => ('donnees' in item ? carteFiche(item) : carteAvis(item))}
          contentContainerStyle={[styles.contenu, { paddingBottom: insets.bottom + 32 }]}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          ListEmptyComponent={
            <Text style={styles.vide}>
              {!estModerateur
                ? 'Cet écran est réservé aux modérateurs.'
                : onglet === 'avis'
                  ? 'Aucun avis en attente.'
                  : 'Aucune fiche à vérifier.'}
            </Text>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1, backgroundColor: colors.background },
  onglets: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 12 },
  contenu: { paddingHorizontal: 16, paddingTop: 4 },
  carte: { gap: 6, padding: 14, borderRadius: radius.lg, backgroundColor: colors.surfaceSoft },
  titre: { fontSize: 16, fontWeight: font.bold, color: colors.ink },
  muet: { fontSize: 14, color: colors.inkMuted },
  texte: { fontSize: 15, color: colors.ink, lineHeight: 21 },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.md },
  alerte: { fontSize: 14, fontWeight: font.bold, color: colors.danger },
  actions: { flexDirection: 'row', gap: 10, marginTop: 6 },
  action: { flex: 1, height: 46 },
  vide: { fontSize: 15, color: colors.inkMuted, textAlign: 'center', paddingVertical: 40 },
});
