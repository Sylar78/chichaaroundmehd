import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bouton } from '@/components/Bouton';
import { Pastille } from '@/components/Pastille';
import { useLieu } from '@/hooks/useLieux';
import { proposerInfos } from '@/lib/donnees';
import {
  adresseWeb,
  AMBIANCES,
  compteInstagram,
  differences,
  EQUIPEMENTS,
  PAIEMENTS,
  SERVICES,
  TABAC,
  type DonneesFiche,
} from '@/lib/fiche';
import { choisirPhoto, type PhotoAvecApercu } from '@/lib/photo';
import { supabase } from '@/lib/supabase';
import { useSession } from '@/state/session';
import { colors, font, radius } from '@/theme';
import type { Lieu } from '@/types';

/** Formulaire « Compléter cette fiche » (modale). La proposition est validée par un modérateur. */
export default function EcranCompleter() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { lieu, erreur } = useLieu(id);
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={styles.ecran} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.entete, { paddingTop: insets.top + 8 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Fermer" onPress={() => router.back()} style={styles.fermer}>
          <Ionicons name="close" size={22} color={colors.ink} />
        </Pressable>
        <Text style={styles.nomLieu} numberOfLines={1}>
          {lieu?.nom}
        </Text>
      </View>
      {lieu ? (
        <Formulaire key={lieu.id} lieu={lieu} />
      ) : lieu === null ? (
        <Text style={styles.aide}>{erreur ?? 'Ce lieu n’existe plus.'}</Text>
      ) : (
        <ActivityIndicator color={colors.ink} style={{ marginTop: 40 }} />
      )}
    </KeyboardAvoidingView>
  );
}

const basculer = (liste: string[], v: string) => (liste.includes(v) ? liste.filter((x) => x !== v) : [...liste, v]);

function Formulaire({ lieu }: { lieu: Lieu }) {
  const insets = useSafeAreaInsets();
  const { session } = useSession();
  const [prix, setPrix] = useState(() =>
    lieu.prix.length
      ? lieu.prix.map((p) => ({ libelle: p.libelle, prix: String(p.prix).replace('.', ',') }))
      : [{ libelle: 'Chicha classique', prix: '' }],
  );
  const [saveurs, setSaveurs] = useState(lieu.saveurs.join(', '));
  const [equipements, setEquipements] = useState({
    terrasse: lieu.terrasse,
    salle: lieu.salle,
    wifi: lieu.wifi,
    accessible_pmr: lieu.accessible_pmr,
  });
  const [ambiances, setAmbiances] = useState(lieu.ambiances);
  const [services, setServices] = useState(lieu.services);
  const [paiements, setPaiements] = useState(lieu.paiements);
  const [tabac, setTabac] = useState(lieu.tabac);
  const [acces, setAcces] = useState(lieu.acces ?? '');
  const [reservation, setReservation] = useState(lieu.reservation_url ?? '');
  const [site, setSite] = useState(lieu.site_web ?? '');
  const [instagram, setInstagram] = useState(lieu.instagram ?? '');
  const [photo, setPhoto] = useState<PhotoAvecApercu | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const majPrix = (i: number, champ: 'libelle' | 'prix', v: string) =>
    setPrix(prix.map((p, j) => (j === i ? { ...p, [champ]: v } : p)));

  /** Lit le formulaire, ou lève une erreur qui dit quoi corriger. */
  const lire = (): DonneesFiche => {
    const lignes = prix
      // Une ligne sans prix est ignorée : c'est ainsi qu'on la retire.
      .filter((p) => p.prix.trim() !== '')
      .map((p) => ({ libelle: p.libelle.trim(), prix: Number(p.prix.replace(',', '.').replace(/[\s€]/g, '')) }));
    for (const l of lignes) {
      if (!l.libelle) throw new Error('Indiquez à quoi correspond chaque prix.');
      if (!(l.prix > 0 && l.prix <= 1000)) throw new Error(`Le prix de « ${l.libelle} » n’est pas valide.`);
    }
    const lien = (saisie: string, nom: string) => {
      if (!saisie.trim()) return null;
      const url = adresseWeb(saisie);
      if (!url) throw new Error(`${nom} : ce n’est pas une adresse web valide.`);
      return url;
    };
    const compte = instagram.trim() ? compteInstagram(instagram) : null;
    if (instagram.trim() && !compte) throw new Error('Le compte Instagram n’est pas valide.');
    return differences(lieu, {
      prix: lignes,
      saveurs: [...new Set(saveurs.split(/[,;\n]/).map((s) => s.trim()).filter(Boolean))],
      ...equipements,
      ambiances,
      services,
      paiements,
      tabac,
      acces: acces.trim() || null,
      reservation_url: lien(reservation, 'Lien de réservation'),
      site_web: lien(site, 'Site web'),
      instagram: compte,
    });
  };

  const envoyer = async () => {
    if (!supabase) {
      Alert.alert('Mode démo', 'Supabase n’est pas encore configuré : la proposition n’a pas été envoyée.');
      return;
    }
    if (!session) {
      router.push('/connexion');
      return;
    }
    setEnvoi(true);
    try {
      const donnees = lire();
      if (Object.keys(donnees).length === 0 && !photo) throw new Error('Vous n’avez rien modifié pour l’instant.');
      await proposerInfos(lieu.id, session.user.id, donnees, photo);
      Alert.alert('Merci !', 'Vos informations seront visibles après vérification.');
      router.back();
    } catch (e) {
      Alert.alert('Envoi impossible', (e as Error).message);
    } finally {
      setEnvoi(false);
    }
  };

  const ajouterPhoto = () =>
    choisirPhoto()
      .then((p) => p && setPhoto(p))
      .catch((e: Error) => Alert.alert('Photo indisponible', e.message));

  return (
    <>
      <ScrollView contentContainerStyle={styles.contenu} keyboardShouldPersistTaps="handled">
        <View style={{ gap: 8 }}>
          <Text style={styles.titre} accessibilityRole="header">
            Compléter la fiche
          </Text>
          <Text style={styles.aide}>Remplissez seulement ce que vous savez. Notre équipe vérifie avant de publier.</Text>
        </View>

        <Bloc titre="Prix">
          {prix.map((p, i) => (
            <View key={i} style={styles.rangeePrix}>
              <TextInput
                accessibilityLabel={`Article ${i + 1}`}
                value={p.libelle}
                onChangeText={(v) => majPrix(i, 'libelle', v)}
                placeholder="Chicha premium"
                placeholderTextColor={colors.inkMuted}
                maxLength={60}
                style={[styles.champ, { flex: 1, minWidth: 0 }]}
              />
              <TextInput
                accessibilityLabel={`Prix en euros de l’article ${i + 1}`}
                value={p.prix}
                onChangeText={(v) => majPrix(i, 'prix', v)}
                placeholder="€"
                placeholderTextColor={colors.inkMuted}
                keyboardType="decimal-pad"
                style={[styles.champ, styles.champPrix]}
              />
            </View>
          ))}
          {prix.length < 20 && (
            <Bouton
              label="Ajouter un prix"
              icone="add"
              variante="doux"
              onPress={() => setPrix([...prix, { libelle: '', prix: '' }])}
            />
          )}
        </Bloc>

        <Champ
          titre="Saveurs"
          value={saveurs}
          onChangeText={setSaveurs}
          placeholder="Menthe, double pomme, pastèque"
          maxLength={600}
          multiline
        />

        <Bloc titre="Sur place">
          {(Object.keys(EQUIPEMENTS) as (keyof typeof EQUIPEMENTS)[]).map((cle) => (
            <View key={cle} style={styles.interrupteur}>
              <Text style={styles.texte}>{EQUIPEMENTS[cle]}</Text>
              <Switch
                accessibilityLabel={EQUIPEMENTS[cle]}
                value={equipements[cle]}
                onValueChange={(v) => setEquipements({ ...equipements, [cle]: v })}
                trackColor={{ true: colors.ink, false: colors.border }}
              />
            </View>
          ))}
          <Choix table={SERVICES} choisis={services} onChoisir={(v) => setServices(basculer(services, v))} />
        </Bloc>

        <Bloc titre="Ambiance">
          <Choix table={AMBIANCES} choisis={ambiances} onChoisir={(v) => setAmbiances(basculer(ambiances, v))} />
        </Bloc>
        <Bloc titre="Tabac">
          <Choix
            table={TABAC}
            choisis={tabac ? [tabac] : []}
            onChoisir={(v) => setTabac(v === tabac ? null : (v as Lieu['tabac']))}
          />
        </Bloc>
        <Bloc titre="Paiement">
          <Choix table={PAIEMENTS} choisis={paiements} onChoisir={(v) => setPaiements(basculer(paiements, v))} />
        </Bloc>

        <Champ
          titre="Transports et parking"
          value={acces}
          onChangeText={setAcces}
          placeholder="Gare de Mantes à 5 min, parking gratuit"
          maxLength={200}
        />
        <Champ titre="Lien de réservation" value={reservation} onChangeText={setReservation} placeholder="lesalon.fr/reserver" web />
        <Champ titre="Site web" value={site} onChangeText={setSite} placeholder="lesalon.fr" web />
        <Champ titre="Instagram" value={instagram} onChangeText={setInstagram} placeholder="@lesalon" web />

        <Bloc titre="Photo du lieu">
          {photo ? (
            <>
              <Image source={{ uri: photo.uri }} style={styles.apercu} accessibilityLabel="Photo jointe" />
              <Bouton label="Retirer la photo" variante="doux" icone="trash-outline" onPress={() => setPhoto(null)} />
            </>
          ) : (
            <Bouton label="Ajouter une photo" variante="contour" icone="image-outline" onPress={ajouterPhoto} />
          )}
        </Bloc>
      </ScrollView>
      <View style={[styles.pied, { paddingBottom: insets.bottom + 14 }]}>
        <Bouton label={envoi ? 'Envoi…' : 'Envoyer pour vérification'} desactive={envoi} onPress={envoyer} />
      </View>
    </>
  );
}

function Bloc({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <View style={styles.bloc}>
      <Text style={styles.sousTitre}>{titre}</Text>
      {children}
    </View>
  );
}

function Choix({
  table,
  choisis,
  onChoisir,
}: {
  table: Record<string, string>;
  choisis: string[];
  onChoisir: (cle: string) => void;
}) {
  return (
    <View style={styles.choix}>
      {Object.entries(table).map(([cle, label]) => (
        <Pastille key={cle} label={label} actif={choisis.includes(cle)} onPress={() => onChoisir(cle)} />
      ))}
    </View>
  );
}

function Champ({ titre, web, ...props }: TextInputProps & { titre: string; web?: boolean }) {
  return (
    <Bloc titre={titre}>
      <TextInput
        accessibilityLabel={titre}
        placeholderTextColor={colors.inkMuted}
        style={[styles.champ, props.multiline && styles.champLong]}
        {...(web && { autoCapitalize: 'none', autoCorrect: false, keyboardType: 'url', maxLength: 500 })}
        {...props}
      />
    </Bloc>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1, backgroundColor: colors.background },
  entete: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 8 },
  fermer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nomLieu: { flexShrink: 1, fontSize: 15, fontWeight: font.semibold, color: colors.inkMuted },
  contenu: { padding: 16, gap: 28 },
  titre: { fontSize: 30, fontWeight: font.heavy, color: colors.ink, letterSpacing: -0.5 },
  aide: { fontSize: 15, color: colors.inkMuted, lineHeight: 21 },
  bloc: { gap: 12 },
  sousTitre: { fontSize: 17, fontWeight: font.heavy, color: colors.ink },
  texte: { fontSize: 16, color: colors.ink },
  rangeePrix: { flexDirection: 'row', gap: 8 },
  champ: {
    minHeight: 52,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
    fontSize: 16,
    color: colors.ink,
  },
  champPrix: { width: 88, textAlign: 'right' },
  champLong: { minHeight: 84, paddingVertical: 12, textAlignVertical: 'top' },
  interrupteur: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 },
  choix: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  apercu: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.lg },
  pied: { paddingHorizontal: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.divider },
});
