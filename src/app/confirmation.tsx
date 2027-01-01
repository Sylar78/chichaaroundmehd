import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bouton } from '@/components/Bouton';
import { lireRetour } from '@/lib/confirmation';
import { supabase } from '@/lib/supabase';
import { colors, font } from '@/theme';

type Etat = 'attente' | 'connecte' | 'confirme' | 'refuse';

const TEXTES: Record<Exclude<Etat, 'attente'>, { titre: string; texte: string }> = {
  connecte: { titre: 'Bienvenue !', texte: 'Votre adresse est confirmée et votre session est ouverte.' },
  confirme: { titre: 'Adresse confirmée', texte: 'Connectez-vous avec votre e-mail et votre mot de passe.' },
  refuse: {
    titre: 'Lien expiré ou déjà utilisé',
    texte: 'Essayez de vous connecter : si votre adresse n’est pas encore confirmée, vous pourrez recevoir un nouveau lien.',
  },
};

/** Ouvert par le lien de confirmation reçu par e-mail (`chichaaroundme://confirmation`). */
export default function EcranConfirmation() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();
  const [etat, setEtat] = useState<Etat>('attente');
  const traite = useRef(false);

  useEffect(() => {
    // Le code ne sert qu'une fois.
    if (traite.current) return;
    traite.current = true;
    const retour = lireRetour(params);
    if (retour.etat !== 'code' || !supabase) {
      setEtat(retour.etat === 'refuse' ? 'refuse' : 'confirme');
      return;
    }
    // Échoue si l'inscription a été faite sur un autre appareil : l'adresse est confirmée quand même.
    supabase.auth
      .exchangeCodeForSession(retour.code)
      .then(({ error }) => setEtat(error ? 'confirme' : 'connecte'))
      .catch(() => setEtat('confirme'));
  }, [params]);

  return (
    <View style={[styles.ecran, { paddingTop: insets.top + 80, paddingBottom: insets.bottom + 24 }]}>
      {etat === 'attente' ? (
        <ActivityIndicator color={colors.ink} />
      ) : (
        <>
          <View style={styles.haut}>
            <Text style={styles.titre} accessibilityRole="header">
              {TEXTES[etat].titre}
            </Text>
            <Text style={styles.texte}>{TEXTES[etat].texte}</Text>
          </View>
          <Bouton
            label={etat === 'connecte' ? 'Découvrir les chichas' : 'Se connecter'}
            onPress={() => {
              router.replace('/');
              if (etat !== 'connecte') router.push('/connexion');
            }}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1, paddingHorizontal: 20, backgroundColor: colors.background },
  haut: { flex: 1, gap: 12 },
  titre: { fontSize: 32, fontWeight: font.heavy, color: colors.ink, letterSpacing: -0.5 },
  texte: { fontSize: 16, color: colors.inkMuted, lineHeight: 23 },
});
