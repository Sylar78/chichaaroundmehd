import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bouton } from '@/components/Bouton';
import { LIEN_RETOUR, messageErreurCompte } from '@/lib/confirmation';
import { supabase } from '@/lib/supabase';
import { colors, font, radius } from '@/theme';

/** Écran 7 : connexion / inscription par e-mail (Supabase Auth). */
export default function EcranConnexion() {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<'connexion' | 'inscription'>('connexion');
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [pseudo, setPseudo] = useState('');
  const [majeur, setMajeur] = useState(false);
  const [envoi, setEnvoi] = useState(false);

  // La base exige un pseudo de 2 à 40 caractères ; il est affiché à côté des avis.
  const pseudoValide = mode === 'connexion' || (pseudo.trim().length >= 2 && pseudo.trim().length <= 40);
  const emailValide = /^\S+@\S+\.\S+$/.test(email);
  const valide = emailValide && motDePasse.length >= 8 && majeur && pseudoValide;

  const renvoyerLien = async () => {
    const { error } = await supabase!.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: LIEN_RETOUR },
    });
    if (error) Alert.alert('Envoi impossible', messageErreurCompte(error));
    else Alert.alert('Vérifiez vos e-mails', 'Un nouveau lien vient de vous être envoyé. Ouvrez-le sur ce téléphone.');
  };

  const motDePasseOublie = async () => {
    if (!supabase) return;
    if (!emailValide) {
      Alert.alert('Mot de passe oublié', 'Indiquez d’abord votre adresse e-mail, puis touchez de nouveau ce lien.');
      return;
    }
    setEnvoi(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: LIEN_RETOUR });
    setEnvoi(false);
    if (error) Alert.alert('Envoi impossible', messageErreurCompte(error));
    else {
      // Supabase ne dit pas si l'adresse est inconnue, pour ne pas révéler qui a un compte.
      Alert.alert('Vérifiez vos e-mails', `Si un compte existe pour ${email}, un lien vient d’être envoyé. Ouvrez-le sur ce téléphone.`);
    }
  };

  const valider = async () => {
    if (!supabase) {
      Alert.alert('Mode démo', 'Renseignez EXPO_PUBLIC_SUPABASE_URL et EXPO_PUBLIC_SUPABASE_ANON_KEY pour activer les comptes.');
      return;
    }
    setEnvoi(true);
    const { error } =
      mode === 'connexion'
        ? await supabase.auth.signInWithPassword({ email, password: motDePasse })
        : await supabase.auth.signUp({
            email,
            password: motDePasse,
            options: {
              data: { majeur_confirme: true, pseudo: pseudo.trim() },
              emailRedirectTo: LIEN_RETOUR,
            },
          });
    setEnvoi(false);
    if (error) {
      Alert.alert(
        'Erreur',
        messageErreurCompte(error),
        error.code === 'email_not_confirmed'
          ? [{ text: 'Fermer', style: 'cancel' }, { text: 'Renvoyer le lien', onPress: renvoyerLien }]
          : undefined,
      );
      return;
    }
    if (mode === 'inscription') {
      Alert.alert('Vérifiez vos e-mails', 'Un lien de confirmation vient de vous être envoyé. Ouvrez-le sur ce téléphone.');
    }
    router.back();
  };

  return (
    <KeyboardAvoidingView style={styles.ecran} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.contenu, { paddingTop: insets.top + 56 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fermer"
          onPress={() => router.back()}
          style={[styles.fermer, { top: insets.top + 8 }]}>
          <Ionicons name="close" size={20} color={colors.ink} />
        </Pressable>

        <View style={{ gap: 10 }}>
          <View style={styles.logo}>
            <Ionicons name="location-outline" size={28} color={colors.white} />
          </View>
          <Text style={styles.titre} accessibilityRole="header">
            Chicha Around Me
          </Text>
          <Text style={styles.intro}>Connectez-vous pour enregistrer vos favoris et publier des avis.</Text>
        </View>

        <View style={{ gap: 16 }}>
          {mode === 'inscription' && (
            <View style={styles.champGroupe}>
              <Text style={styles.label} nativeID="label-pseudo">
                Pseudo (visible sur vos avis)
              </Text>
              <TextInput
                accessibilityLabelledBy="label-pseudo"
                value={pseudo}
                onChangeText={setPseudo}
                autoCapitalize="none"
                maxLength={40}
                style={styles.champ}
              />
            </View>
          )}
          <View style={styles.champGroupe}>
            <Text style={styles.label} nativeID="label-email">
              Adresse e-mail
            </Text>
            <TextInput
              accessibilityLabelledBy="label-email"
              value={email}
              onChangeText={(v) => setEmail(v.trim())}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              placeholder="vous@exemple.fr"
              placeholderTextColor={colors.inkMuted}
              style={styles.champ}
            />
          </View>
          <View style={styles.champGroupe}>
            <Text style={styles.label} nativeID="label-mdp">
              Mot de passe (8 caractères minimum)
            </Text>
            <TextInput
              accessibilityLabelledBy="label-mdp"
              value={motDePasse}
              onChangeText={setMotDePasse}
              secureTextEntry
              autoComplete={mode === 'connexion' ? 'current-password' : 'new-password'}
              style={styles.champ}
            />
            {mode === 'connexion' && (
              <Pressable accessibilityRole="button" disabled={envoi} onPress={motDePasseOublie} style={styles.oublie}>
                <Text style={[styles.texte, styles.lien]}>Mot de passe oublié ?</Text>
              </Pressable>
            )}
          </View>
          <View style={styles.majeur}>
            <Text style={styles.texte}>Je confirme avoir 18 ans ou plus</Text>
            <Switch
              accessibilityLabel="Je confirme avoir 18 ans ou plus"
              value={majeur}
              onValueChange={setMajeur}
              trackColor={{ true: colors.ink, false: colors.border }}
            />
          </View>
          <Bouton
            label={envoi ? 'Patientez…' : mode === 'connexion' ? 'Se connecter' : 'Créer mon compte'}
            desactive={!valide || envoi}
            onPress={valider}
          />
        </View>
      </View>

      <View style={[styles.bas, { paddingBottom: insets.bottom + 24 }]}>
        <Text style={styles.texte}>{mode === 'connexion' ? 'Pas encore de compte ?' : 'Déjà inscrit ?'} </Text>
        <Pressable accessibilityRole="button" onPress={() => setMode(mode === 'connexion' ? 'inscription' : 'connexion')}>
          <Text style={[styles.texte, styles.lien]}>{mode === 'connexion' ? 'Créer un compte' : 'Se connecter'}</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1, backgroundColor: colors.background },
  contenu: { flex: 1, paddingHorizontal: 20, gap: 28 },
  fermer: {
    position: 'absolute',
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titre: { fontSize: 32, fontWeight: font.heavy, color: colors.ink, letterSpacing: -0.5 },
  intro: { fontSize: 16, color: colors.inkMuted, lineHeight: 22 },
  champGroupe: { gap: 6 },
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
  oublie: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  majeur: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 },
  texte: { fontSize: 15, color: colors.ink },
  lien: { fontWeight: font.bold, textDecorationLine: 'underline' },
  bas: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
});
