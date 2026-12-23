import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bouton } from '@/components/Bouton';
import { Accordeon } from '@/components/fiche/Accordeon';
import { Galerie } from '@/components/fiche/Galerie';
import { MiniCarte } from '@/components/fiche/MiniCarte';
import { HAUTEUR_ONGLETS, Onglets } from '@/components/fiche/Onglets';
import { useLieu } from '@/hooks/useLieux';
import { useMaintenant } from '@/hooks/useMaintenant';
import { usePosition } from '@/hooks/usePosition';
import { signalerAvis, type MotifSignalement } from '@/lib/donnees';
import { appreciation, caracteristiques, libelles, PAIEMENTS, prixChicha, SERVICES } from '@/lib/fiche';
import {
  distanceEnMetres,
  etatOuverture,
  formatDistance,
  formatJour,
  formatNiveauPrix,
  formatNote,
  formatOuverture,
  formatPrix,
  nomJour,
} from '@/lib/format';
import { messagePartage } from '@/lib/partage';
import { useFavoris } from '@/state/favoris';
import { useSession } from '@/state/session';
import { colors, font, radius } from '@/theme';

const ONGLETS = [
  { id: 'menu', label: 'Menu' },
  { id: 'avis', label: 'Avis' },
  { id: 'localisation', label: 'Localisation' },
  { id: 'details', label: 'Détails' },
] as const;
type Section = (typeof ONGLETS)[number]['id'];

const AVIS_VISIBLES = 3;

const ouvrir = (url: string) =>
  Linking.openURL(url).catch(() => Alert.alert('Ouverture impossible', 'Aucune application ne peut ouvrir ce lien.'));

/** Écran 3 : fiche d'un lieu, sur une seule page. Les onglets font défiler jusqu'à chaque partie. */
export default function EcranFiche() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { lieu, avis, erreur, recharger } = useLieu(id);
  const insets = useSafeAreaInsets();
  const { estFavori, basculerFavori } = useFavoris();
  const { session } = useSession();
  const { position, autorisee } = usePosition();
  const maintenant = useMaintenant();

  const page = useRef<ScrollView>(null);
  const positions = useRef<Partial<Record<Section, number>>>({});
  // Pendant le défilement lancé par un onglet, c'est l'onglet choisi qui reste actif.
  const enRoute = useRef(false);
  const [actif, setActif] = useState<Section>('menu');
  const [tousLesAvis, setTousLesAvis] = useState(false);
  const [semaine, setSemaine] = useState(false);
  const [copiee, setCopiee] = useState(false);

  if (lieu === undefined) {
    return (
      <View style={[styles.message, { paddingTop: insets.top + 80 }]}>
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }

  if (!lieu) {
    return (
      <View style={[styles.message, { paddingTop: insets.top + 80 }]}>
        <Text style={styles.titre}>{erreur ? 'Fiche indisponible' : 'Lieu introuvable'}</Text>
        <Text style={styles.muet}>{erreur ?? 'Ce lieu n’existe plus.'}</Text>
        {erreur && <Bouton label="Réessayer" onPress={recharger} />}
        <Bouton label="Retour" variante="doux" onPress={() => router.back()} />
      </View>
    );
  }

  const reperer = (section: Section) => (e: LayoutChangeEvent) => {
    positions.current[section] = e.nativeEvent.layout.y;
  };

  const allerA = (section: Section) => {
    enRoute.current = true;
    setActif(section);
    page.current?.scrollTo({ y: (positions.current[section] ?? 0) - HAUTEUR_ONGLETS, animated: true });
  };

  const suivreDefilement = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (enRoute.current) return;
    const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
    const enBas = contentOffset.y + layoutMeasurement.height >= contentSize.height - 4;
    const repere = contentOffset.y + HAUTEUR_ONGLETS + 40;
    const passees = ONGLETS.filter((o) => (positions.current[o.id] ?? Infinity) <= repere);
    setActif(enBas ? 'details' : (passees[passees.length - 1]?.id ?? 'menu'));
  };

  const reprendreSuivi = () => {
    enRoute.current = false;
  };

  const signaler = (avisId: string) => {
    if (!session) {
      router.push('/connexion');
      return;
    }
    const envoyer = (motif: MotifSignalement) =>
      signalerAvis(avisId, session.user.id, motif)
        .then((nouveau) =>
          Alert.alert(
            nouveau ? 'Merci' : 'Déjà signalé',
            nouveau ? 'Notre équipe va vérifier cet avis.' : 'Vous avez déjà signalé cet avis.',
          ),
        )
        .catch((e: Error) => Alert.alert('Signalement impossible', e.message));
    Alert.alert('Signaler cet avis', 'Pourquoi ?', [
      { text: 'Faux avis', onPress: () => envoyer('faux_avis') },
      { text: 'Contenu inapproprié', onPress: () => envoyer('inapproprie') },
      { text: 'Annuler', style: 'cancel' },
    ]);
  };

  const itineraire = () => {
    const q = `${lieu.latitude},${lieu.longitude}`;
    ouvrir(
      Platform.select({
        ios: `maps:0,0?q=${encodeURIComponent(lieu.nom)}&ll=${q}`,
        default: `geo:0,0?q=${q}(${encodeURIComponent(lieu.nom)})`,
      }),
    );
  };

  const partager = () => {
    Share.share({ message: messagePartage(lieu) }).catch((e: Error) => Alert.alert('Partage impossible', e.message));
  };

  const adresse = [lieu.adresse, lieu.ville].filter(Boolean).join(', ');
  const copierAdresse = async () => {
    await Clipboard.setStringAsync(adresse);
    setCopiee(true);
    setTimeout(() => setCopiee(false), 2000);
  };

  const completer = () => router.push({ pathname: '/completer/[id]', params: { id: lieu.id } });
  const donnerAvis = () => router.push({ pathname: '/avis/[id]', params: { id: lieu.id } });

  const favori = estFavori(lieu.id);
  const ouverture = etatOuverture(lieu.horaires, maintenant);
  const jourCourant = maintenant.getDay();
  const desPrix = prixChicha(lieu.prix);
  const photos = [...lieu.photos, ...avis.flatMap((a) => a.photo_url ?? [])];
  const jours = semaine ? [0, 1, 2, 3, 4, 5, 6].map((n) => (jourCourant + n) % 7) : [jourCourant];
  const groupes = [
    { icone: 'checkmark-circle-outline', titre: 'Caractéristiques', elements: caracteristiques(lieu) },
    { icone: 'restaurant-outline', titre: 'Sur place', elements: libelles(lieu.services, SERVICES) },
    { icone: 'card-outline', titre: 'Modes de paiement', elements: libelles(lieu.paiements, PAIEMENTS) },
  ] as const;
  const remplis = groupes.filter((g) => g.elements.length > 0);
  const contacts = [
    lieu.telephone && { icone: 'call-outline', texte: lieu.telephone, url: `tel:${lieu.telephone}` },
    lieu.site_web && { icone: 'globe-outline', texte: 'Site web', url: lieu.site_web },
    lieu.instagram && {
      icone: 'logo-instagram',
      texte: `@${lieu.instagram}`,
      url: `https://www.instagram.com/${lieu.instagram}`,
    },
  ].filter((c) => !!c) as { icone: keyof typeof Ionicons.glyphMap; texte: string; url: string }[];
  const reservation = lieu.reservation_url
    ? { label: 'Réserver', icone: 'calendar-outline' as const, url: lieu.reservation_url }
    : lieu.telephone
      ? { label: 'Appeler', icone: 'call-outline' as const, url: `tel:${lieu.telephone}` }
      : null;

  return (
    <View style={styles.ecran}>
      <View style={[styles.barre, { paddingTop: insets.top + 8 }]}>
        <BoutonRond icone="close" label="Fermer" onPress={() => router.back()} />
        <View style={styles.barreDroite}>
          <BoutonRond icone="share-outline" label="Partager" onPress={partager} />
          <BoutonRond
            icone={favori ? 'heart' : 'heart-outline'}
            label={favori ? 'Retirer des favoris' : 'Ajouter aux favoris'}
            couleur={favori ? colors.accent : colors.ink}
            onPress={() => basculerFavori(lieu.id)}
          />
        </View>
      </View>

      <ScrollView
        ref={page}
        style={{ flex: 1 }}
        // Les onglets sont le deuxième enfant : ils se fixent en haut quand on défile.
        stickyHeaderIndices={[1]}
        scrollEventThrottle={32}
        onScroll={suivreDefilement}
        onScrollBeginDrag={reprendreSuivi}
        onMomentumScrollEnd={reprendreSuivi}>
        <View style={styles.entete}>
          <Text style={styles.titre} accessibilityRole="header">
            {lieu.nom}
          </Text>
          <Ligne icone="location-outline">
            {adresse}
            {autorisee && ` · à ${formatDistance(distanceEnMetres(position, lieu))}`}
          </Ligne>
          <Ligne icone="pricetag-outline">
            {desPrix === null ? `Prix : ${formatNiveauPrix(lieu.niveau_prix)}` : `Chicha dès ${formatPrix(desPrix)}`}
          </Ligne>
          <Ligne icone="star-outline">
            {lieu.nombre_avis > 0 ? (
              <>
                <Text style={styles.fort}>{formatNote(lieu.note_moyenne)}</Text> ({lieu.nombre_avis} avis)
              </>
            ) : (
              'Pas encore d’avis'
            )}
          </Ligne>
          <Ligne icone="time-outline">
            <Text style={ouverture.etat === 'ouvert' && styles.ouvert}>{formatOuverture(ouverture, maintenant)}</Text>
          </Ligne>
          <View style={{ marginTop: 8 }}>
            {photos.length > 0 ? (
              <Galerie photos={photos} />
            ) : (
              <Pressable accessibilityRole="button" onPress={completer} style={styles.sansPhoto}>
                <Ionicons name="camera-outline" size={26} color={colors.ink} />
                <Text style={styles.texte}>Ajouter la première photo</Text>
              </Pressable>
            )}
          </View>
        </View>

        <Onglets onglets={ONGLETS} actif={actif} onChoisir={allerA} />

        <View style={styles.section} onLayout={reperer('menu')}>
          <Text style={styles.sectionTitre} accessibilityRole="header">
            Menu
          </Text>
          {lieu.prix.length > 0 ? (
            <View style={styles.boite}>
              {lieu.prix.map((p, i) => (
                <View key={`${p.libelle}-${i}`} style={[styles.lignePrix, i > 0 && styles.separateur]}>
                  <Text style={[styles.texte, { flexShrink: 1 }]}>{p.libelle}</Text>
                  <Text style={[styles.texte, styles.fort]}>{formatPrix(p.prix)}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Manque texte="Prix non renseignés." onPress={completer} />
          )}
          <Text style={styles.sousTitre}>Saveurs</Text>
          {lieu.saveurs.length > 0 ? (
            <View style={styles.saveurs}>
              {lieu.saveurs.map((s) => (
                <Text key={s} style={styles.saveur}>
                  {s}
                </Text>
              ))}
            </View>
          ) : (
            <Manque texte="Saveurs non renseignées." onPress={completer} />
          )}
        </View>

        <View style={styles.section} onLayout={reperer('avis')}>
          <Text style={styles.sectionTitre} accessibilityRole="header">
            Avis
          </Text>
          {lieu.nombre_avis > 0 ? (
            <View style={[styles.boite, styles.boiteNote]}>
              <View style={styles.ligne}>
                <Text style={styles.grandeNote}>{formatNote(lieu.note_moyenne)}</Text>
                <Text style={styles.badge}>{appreciation(lieu.note_moyenne)}</Text>
              </View>
              <Text style={styles.muet}>Sur 5, d’après {lieu.nombre_avis} avis relus par notre équipe</Text>
            </View>
          ) : (
            <Text style={styles.muet}>Soyez la première personne à donner votre avis.</Text>
          )}
          {avis.slice(0, tousLesAvis ? undefined : AVIS_VISIBLES).map((a) => (
            <View key={a.id} style={[styles.boite, styles.avis]}>
              <View style={styles.ligneEntre}>
                <Text style={[styles.texte, styles.fort]}>{a.auteur}</Text>
                <Text style={styles.muet}>{new Date(a.cree_le).toLocaleDateString('fr-FR')}</Text>
              </View>
              <Text style={[styles.texte, styles.fort]}>{a.note}/5</Text>
              <Text style={styles.texte}>{a.commentaire}</Text>
              {a.photo_url && (
                <Image source={{ uri: a.photo_url }} style={styles.photoAvis} accessibilityLabel="Photo de l’avis" />
              )}
              <Pressable accessibilityRole="button" onPress={() => signaler(a.id)} style={styles.lienZone}>
                <Text style={styles.signaler}>Signaler</Text>
              </Pressable>
            </View>
          ))}
          {!tousLesAvis && avis.length > AVIS_VISIBLES && (
            <Bouton label="Voir plus d’avis" variante="doux" onPress={() => setTousLesAvis(true)} />
          )}
          <Bouton label="Laisser un avis" variante="contour" onPress={donnerAvis} />
        </View>

        <View style={styles.section} onLayout={reperer('localisation')}>
          <Text style={styles.sectionTitre} accessibilityRole="header">
            Localisation
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Ouvrir l’itinéraire" onPress={itineraire}>
            <MiniCarte position={lieu} />
          </Pressable>
          <View style={styles.ligneEntre}>
            <Text style={[styles.texte, { flexShrink: 1 }]}>
              {lieu.adresse}
              {'\n'}
              {lieu.ville}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={copiee ? 'Adresse copiée' : 'Copier l’adresse'}
              onPress={copierAdresse}
              style={styles.copier}>
              <Ionicons name={copiee ? 'checkmark' : 'copy-outline'} size={22} color={copiee ? colors.open : colors.ink} />
            </Pressable>
          </View>
          {lieu.acces && <Ligne icone="bus-outline">{lieu.acces}</Ligne>}
        </View>

        <View style={styles.section} onLayout={reperer('details')}>
          <Text style={styles.sectionTitre} accessibilityRole="header">
            Détails
          </Text>

          <Text style={styles.sousTitre}>Horaires</Text>
          {lieu.horaires.length > 0 ? (
            <View style={[styles.boite, { paddingTop: 14 }]}>
              {jours.map((jour) => (
                <View key={jour} style={styles.jour}>
                  <View style={styles.ligne}>
                    <Text style={[styles.texte, styles.fort]}>{nomJour(jour)}</Text>
                    {jour === jourCourant && <Text style={styles.badge}>Aujourd’hui</Text>}
                  </View>
                  <Text style={styles.muet}>{formatJour(lieu.horaires, jour)}</Text>
                </View>
              ))}
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: semaine }}
                onPress={() => setSemaine(!semaine)}
                style={[styles.voirPlus, styles.separateur]}>
                <Text style={styles.lien}>{semaine ? 'Voir moins' : 'Toute la semaine'}</Text>
                <Ionicons name={semaine ? 'chevron-up' : 'chevron-down'} size={18} color={colors.ink} />
              </Pressable>
            </View>
          ) : (
            <Text style={styles.muet}>Horaires non renseignés.</Text>
          )}

          <Text style={styles.sousTitre}>Caractéristiques et services</Text>
          {remplis.length > 0 ? (
            <View style={[styles.boite, { paddingHorizontal: 0 }]}>
              {remplis.map((g, i) => (
                <Accordeon key={g.titre} icone={g.icone} titre={g.titre} elements={g.elements} separateur={i > 0} />
              ))}
            </View>
          ) : (
            <Manque texte="Services non renseignés." onPress={completer} />
          )}

          {contacts.length > 0 && (
            <>
              <Text style={styles.sousTitre}>Contact</Text>
              <View style={[styles.boite, { paddingHorizontal: 0 }]}>
                {contacts.map((c, i) => (
                  <Pressable
                    key={c.url}
                    accessibilityRole="link"
                    onPress={() => ouvrir(c.url)}
                    style={[styles.contact, i > 0 && styles.separateur]}>
                    <Ionicons name={c.icone} size={22} color={colors.ink} />
                    <Text style={[styles.texte, { flex: 1 }]}>{c.texte}</Text>
                    <Ionicons name="chevron-forward" size={18} color={colors.inkMuted} />
                  </Pressable>
                ))}
              </View>
            </>
          )}

          <View style={[styles.boite, styles.completer]}>
            <Text style={[styles.texte, styles.fort]}>Vous connaissez ce lieu ?</Text>
            <Text style={styles.muet}>
              {lieu.verifie_le
                ? `Informations vérifiées le ${new Date(lieu.verifie_le).toLocaleDateString('fr-FR')}.`
                : 'Ces informations n’ont pas encore été vérifiées.'}
            </Text>
            <Bouton label="Compléter cette fiche" icone="create-outline" variante="contour" onPress={completer} />
          </View>
          <Text style={styles.sante}>
            Réservé aux personnes de 18 ans et plus. Fumer la chicha, avec ou sans tabac, nuit gravement à la santé.
          </Text>
        </View>
      </ScrollView>

      <View style={[styles.pied, { paddingBottom: insets.bottom + 12 }]}>
        <Bouton
          label="Itinéraire"
          icone="navigate-outline"
          variante={reservation ? 'doux' : 'plein'}
          onPress={itineraire}
          style={{ flex: 1 }}
        />
        {reservation && (
          <Bouton
            label={reservation.label}
            icone={reservation.icone}
            onPress={() => ouvrir(reservation.url)}
            style={{ flex: 1 }}
          />
        )}
      </View>
    </View>
  );
}

function BoutonRond({
  icone,
  label,
  couleur = colors.ink,
  onPress,
}: {
  icone: keyof typeof Ionicons.glyphMap;
  label: string;
  couleur?: string;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.boutonRond}>
      <Ionicons name={icone} size={22} color={couleur} />
    </Pressable>
  );
}

/** Une information de l'en-tête, avec son icône. */
function Ligne({ icone, children }: { icone: keyof typeof Ionicons.glyphMap; children: React.ReactNode }) {
  return (
    <View style={styles.info}>
      <Ionicons name={icone} size={20} color={colors.ink} />
      <Text style={styles.infoTexte}>{children}</Text>
    </View>
  );
}

/** Information absente, avec une invitation à la compléter. */
function Manque({ texte, onPress }: { texte: string; onPress: () => void }) {
  return (
    <View style={styles.manque}>
      <Text style={styles.muet}>{texte}</Text>
      <Pressable accessibilityRole="button" onPress={onPress} hitSlop={10}>
        <Text style={styles.lien}>Compléter</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1, backgroundColor: colors.background },
  message: { flex: 1, padding: 16, gap: 16, backgroundColor: colors.background },
  barre: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 8 },
  barreDroite: { flexDirection: 'row', gap: 10 },
  boutonRond: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  entete: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 20, gap: 10 },
  titre: { fontSize: 28, fontWeight: font.heavy, color: colors.ink, letterSpacing: -0.4 },
  info: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  infoTexte: { flex: 1, fontSize: 15, color: colors.inkMuted, lineHeight: 21 },
  ouvert: { color: colors.open, fontWeight: font.bold },
  sansPhoto: {
    height: 120,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  section: { paddingHorizontal: 16, paddingTop: 24, paddingBottom: 12, gap: 14 },
  sectionTitre: { fontSize: 24, fontWeight: font.heavy, color: colors.ink, letterSpacing: -0.3 },
  sousTitre: { fontSize: 17, fontWeight: font.bold, color: colors.ink, marginTop: 6 },
  texte: { fontSize: 15, color: colors.ink, lineHeight: 21 },
  fort: { fontWeight: font.bold, color: colors.ink },
  muet: { flexShrink: 1, fontSize: 15, color: colors.inkMuted, lineHeight: 21 },
  lien: { fontSize: 15, fontWeight: font.semibold, color: colors.ink, textDecorationLine: 'underline' },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  ligneEntre: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  boite: { borderRadius: radius.lg, backgroundColor: colors.surfaceSoft, paddingHorizontal: 16 },
  separateur: { borderTopWidth: 1, borderTopColor: colors.border },
  lignePrix: { flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 13 },
  saveurs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  saveur: {
    fontSize: 14,
    fontWeight: font.semibold,
    color: colors.ink,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    overflow: 'hidden',
  },
  boiteNote: { paddingVertical: 16, gap: 6 },
  grandeNote: { fontSize: 40, fontWeight: font.heavy, color: colors.ink, letterSpacing: -1 },
  badge: {
    fontSize: 13,
    fontWeight: font.semibold,
    color: colors.ink,
    backgroundColor: '#E4E4E4',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 13,
    overflow: 'hidden',
  },
  avis: { paddingVertical: 14, gap: 6 },
  photoAvis: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.md },
  lienZone: { alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center' },
  signaler: { fontSize: 13, color: colors.inkMuted, textDecorationLine: 'underline' },
  copier: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  jour: { gap: 4, paddingBottom: 14 },
  voirPlus: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 50 },
  contact: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56, paddingHorizontal: 16 },
  completer: { marginTop: 8, paddingVertical: 16, gap: 10 },
  manque: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  sante: { fontSize: 13, color: colors.inkMuted, lineHeight: 18, paddingVertical: 8 },
  pied: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    backgroundColor: colors.background,
  },
});
