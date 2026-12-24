import * as Linking from 'expo-linking';
import { StyleSheet, Text, View } from 'react-native';

import { Bouton } from '@/components/Bouton';
import { PageTexte, type Section } from '@/components/PageTexte';
import { AIDE_ARRET, contactRenseigne, LEGAL } from '@/lib/legal';
import { colors, font, radius } from '@/theme';

const QUESTIONS: Section[] = [
  {
    titre: 'Aucun lieu n’apparaît',
    paragraphes: [
      'Vérifiez que la localisation est autorisée pour Chicha Around Me dans les réglages du téléphone, puis élargissez la distance dans les filtres. Vous pouvez aussi déplacer la carte et toucher « Rechercher dans cette zone », ou taper une ville dans la barre de recherche.',
    ],
  },
  {
    titre: 'Comment publier un avis',
    paragraphes: [
      'Connectez-vous depuis le Profil, ouvrez la fiche du lieu et touchez « Laisser un avis ». Vous pouvez joindre une photo. Un seul avis par lieu est possible.',
    ],
  },
  {
    titre: 'Pourquoi mon avis n’est pas encore visible',
    paragraphes: [
      'Chaque avis est relu par un modérateur avant d’être publié, pour écarter les faux avis. Suivez son état dans Profil, puis « Mes avis ».',
    ],
  },
  {
    titre: 'Une fiche est fausse ou incomplète',
    paragraphes: [
      'Sur la fiche, touchez « Compléter cette fiche » pour proposer les prix, les saveurs, les services ou une photo. Vos propositions sont vérifiées avant d’apparaître.',
    ],
  },
  {
    titre: 'Supprimer mon compte',
    paragraphes: [
      'Dans le Profil, touchez « Supprimer mon compte ». Votre compte, vos avis, vos photos et vos favoris sont effacés immédiatement.',
    ],
  },
  {
    titre: 'Arrêter de fumer',
    paragraphes: [
      `Tabac Info Service répond gratuitement au ${AIDE_ARRET.telephone} et propose un accompagnement par des tabacologues.`,
    ],
  },
];

export default function EcranAide() {
  return (
    <PageTexte titre="Aide" sections={QUESTIONS}>
      <View style={styles.boutons}>
        <Bouton
          label="Tabac Info Service"
          icone="open-outline"
          variante="doux"
          onPress={() => Linking.openURL(AIDE_ARRET.site)}
        />
        {contactRenseigne ? (
          <Bouton
            label="Nous écrire"
            icone="mail-outline"
            onPress={() => Linking.openURL(`mailto:${LEGAL.email}?subject=${encodeURIComponent('Chicha Around Me')}`)}
          />
        ) : (
          <View style={styles.encart}>
            <Text style={styles.encartTexte}>Contact : {LEGAL.email}</Text>
          </View>
        )}
      </View>
    </PageTexte>
  );
}

const styles = StyleSheet.create({
  boutons: { gap: 10 },
  encart: { padding: 16, borderRadius: radius.lg, backgroundColor: colors.surfaceSoft },
  encartTexte: { fontSize: 15, fontWeight: font.medium, color: colors.ink },
});
