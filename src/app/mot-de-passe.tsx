import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bouton } from '@/components/Bouton';
import { messageErreurCompte } from '@/lib/confirmation';
import { supabase } from '@/lib/supabase';
import { useSession } from '@/state/session';
import { colors, font, radius } from '@/theme';

/** Choix d'un nouveau mot de passe, après ouverture du lien « mot de passe oublié » (`confirmation.tsx`). */
export default function EcranMotDePasse() {
  const insets = useSafeAreaInsets();
  const { session } = useSession();
  const [motDePasse, setMotDePasse] = useState('');
  const [envoi, setEnvoi] = useState(false);

  const enregistrer = async () => {
    if (!supabase) return;
    setEnvoi(true);
    const { error } = await supabase.auth.updateUser({ password: motDePasse });
    setEnvoi(false);
    if (error) {
      Alert.alert('Enregistrement impossible', messageErreurCompte(error));
      return;
    }
    Alert.alert('Mot de passe changé', 'Vous êtes de nouveau dans votre compte.');
    router.replace('/');
  };

  return (
    <KeyboardAvoidingView style={styles.ecran} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.contenu, { paddingTop: insets.top + 56 }]}>
        <Text style={styles.titre} accessibilityRole="header">
          Nouveau mot de passe
        </Text>
        {session ? (
          <>
            <Text style={styles.texte}>Pour le compte {session.user.email}</Text>
            <View style={{ gap: 6 }}>
              <Text style={styles.label} nativeID="label-nouveau-mdp">
                Mot de passe (8 caractères minimum)
              </Text>
              <TextInput
                accessibilityLabelledBy="label-nouveau-mdp"
                value={motDePasse}
                onChangeText={setMotDePasse}
                secureTextEntry
                autoFocus
                autoComplete="new-password"
                style={styles.champ}
              />
            </View>
            <Bouton
              label={envoi ? 'Patientez…' : 'Enregistrer'}
              desactive={motDePasse.length < 8 || envoi}
              onPress={enregistrer}
            />
          </>
        ) : (
          <>
            <Text style={styles.texte}>
              Ouvrez le lien reçu par e-mail pour choisir un nouveau mot de passe. Vous pouvez en demander un depuis
              l’écran de connexion.
            </Text>
            <Bouton label="Retour à l’accueil" onPress={() => router.replace('/')} />
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1, backgroundColor: colors.background },
  contenu: { flex: 1, paddingHorizontal: 20, gap: 20 },
  titre: { fontSize: 32, fontWeight: font.heavy, color: colors.ink, letterSpacing: -0.5 },
  texte: { fontSize: 16, color: colors.inkMuted, lineHeight: 23 },
  label: { fontSize: 15, fontWeight: font.bold, color: colors.ink },
  champ: {
    height: 54,
    paddingHorizontal: 16,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
    fontSize: 16,
    color: colors.ink,
  },
});
