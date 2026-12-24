import Constants from 'expo-constants';
import { StyleSheet, Text, View } from 'react-native';

import { PageTexte, type Section } from '@/components/PageTexte';
import { LEGAL, RAPPEL_SANTE } from '@/lib/legal';
import { colors, font, radius } from '@/theme';

const SECTIONS: Section[] = [
  {
    titre: 'Éditeur',
    paragraphes: [
      `${LEGAL.editeur}\n${LEGAL.adresse}\n${LEGAL.email}`,
      `Directeur de la publication : ${LEGAL.directeurPublication}.`,
    ],
  },
  {
    titre: 'Hébergement',
    paragraphes: ['Données et photos : Supabase Inc. (supabase.com).', 'Distribution de l’app : Apple App Store et Google Play.'],
  },
  {
    titre: 'Informations sur les lieux',
    paragraphes: [
      'Les fiches sont construites à partir de Google Places et complétées par les membres, après vérification par un modérateur. Les horaires, les prix et les services sont donnés à titre indicatif : vérifiez-les auprès du lieu avant de vous déplacer.',
      'Chicha Around Me est un annuaire. L’app ne fait la promotion d’aucun produit du tabac et n’est liée à aucun des lieux présentés, sauf mention contraire.',
    ],
  },
  {
    titre: 'Avis des membres',
    paragraphes: [
      'Les avis sont publiés après modération. Un seul avis par compte et par lieu est accepté. Un avis peut être signalé depuis la fiche : il repasse alors en modération. Un gérant qui conteste un avis peut nous écrire.',
    ],
  },
  {
    titre: 'Propriété intellectuelle',
    paragraphes: [
      'Le nom, le logo et le design de Chicha Around Me appartiennent à leur éditeur. En publiant un avis ou une photo, vous nous autorisez à les afficher dans l’app tant qu’ils restent en ligne.',
    ],
  },
];

export default function EcranMentionsLegales() {
  const version = Constants.expoConfig?.version;
  return (
    <PageTexte titre="À propos" sections={SECTIONS}>
      <View style={styles.sante}>
        <Text style={styles.santeTitre}>Rappel santé</Text>
        <Text style={styles.santeTexte}>{RAPPEL_SANTE}</Text>
      </View>
      {version && <Text style={styles.version}>Chicha Around Me, version {version}</Text>}
    </PageTexte>
  );
}

const styles = StyleSheet.create({
  sante: { gap: 6, padding: 16, borderRadius: radius.lg, backgroundColor: colors.surfaceSoft },
  santeTitre: { fontSize: 15, fontWeight: font.bold, color: colors.ink },
  santeTexte: { fontSize: 14, lineHeight: 20, color: colors.ink },
  version: { fontSize: 13, color: colors.inkMuted, textAlign: 'center' },
});
