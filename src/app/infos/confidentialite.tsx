import { PageTexte, type Section } from '@/components/PageTexte';
import { LEGAL } from '@/lib/legal';

const SECTIONS: Section[] = [
  {
    titre: 'Qui est responsable de vos données',
    paragraphes: [
      `${LEGAL.editeur}, ${LEGAL.adresse}, est responsable du traitement des données de Chicha Around Me. Pour toute question : ${LEGAL.email}.`,
    ],
  },
  {
    titre: 'Ce que nous collectons',
    paragraphes: [
      'Sans compte : aucune donnée personnelle n’est enregistrée sur nos serveurs. Vos favoris restent sur votre téléphone.',
      'Avec un compte : votre adresse e-mail, votre pseudo, votre confirmation d’avoir 18 ans ou plus, vos favoris, vos avis (note, commentaire, photo éventuelle), les informations et photos que vous proposez pour une fiche, et les avis que vous signalez. Votre mot de passe est chiffré et nous ne le voyons jamais.',
    ],
  },
  {
    titre: 'Votre position',
    paragraphes: [
      'Si vous l’autorisez, votre position sert à centrer la carte et à calculer les distances, sur votre téléphone. Pour trouver les lieux proches, l’app demande au serveur les lieux d’une zone autour de vous : cette zone n’est ni enregistrée ni liée à votre compte.',
      'La recherche par ville ou par quartier passe par le service de cartes de votre téléphone (Apple ou Google).',
    ],
  },
  {
    titre: 'Pourquoi nous les utilisons',
    paragraphes: [
      'Faire fonctionner votre compte, garder vos favoris, publier vos avis et vos propositions après modération, et lutter contre les faux avis et les abus. Ces traitements reposent sur l’exécution du service que vous utilisez et sur notre intérêt à garder des avis fiables.',
      'Nous ne vendons pas vos données et nous ne les utilisons pas pour vous envoyer de la publicité ciblée.',
    ],
  },
  {
    titre: 'Ce que voient les autres membres',
    paragraphes: [
      'Une fois publiés, vos avis et leurs photos sont visibles par tous, avec votre pseudo. Votre adresse e-mail n’est jamais affichée.',
    ],
  },
  {
    titre: 'Publicité',
    paragraphes: [
      'L’app peut afficher une bannière publicitaire fournie par Google AdMob. Les annonces ne sont pas personnalisées. Google peut toutefois utiliser des identifiants techniques de votre appareil pour limiter la répétition des annonces, mesurer leur affichage et lutter contre la fraude, selon votre choix de consentement. Vous pouvez revoir ce choix à tout moment depuis le Profil.',
    ],
  },
  {
    titre: 'Où sont vos données',
    paragraphes: [
      'La base de données, les comptes et les photos sont hébergés par Supabase (supabase.com). Les informations de départ des lieux (nom, adresse, horaires) proviennent de Google Places.',
    ],
  },
  {
    titre: 'Combien de temps',
    paragraphes: [
      'Vos données sont gardées tant que votre compte existe. Quand vous supprimez votre compte depuis le Profil, votre compte, vos avis, vos photos et vos favoris sont effacés immédiatement et définitivement.',
    ],
  },
  {
    titre: 'Vos droits',
    paragraphes: [
      `Vous pouvez accéder à vos données, les corriger, les effacer, en recevoir une copie ou vous opposer à leur traitement en écrivant à ${LEGAL.email}. Si vous estimez que vos droits ne sont pas respectés, vous pouvez saisir la CNIL (cnil.fr).`,
    ],
  },
  {
    titre: 'Réservé aux adultes',
    paragraphes: ['Chicha Around Me est réservée aux personnes de 18 ans ou plus. Nous ne collectons pas sciemment de données de mineurs.'],
  },
];

export default function EcranConfidentialite() {
  return (
    <PageTexte
      titre="Confidentialité"
      intro={`Ce que Chicha Around Me fait de vos données. Dernière mise à jour : ${LEGAL.miseAJour}.`}
      sections={SECTIONS}
    />
  );
}
