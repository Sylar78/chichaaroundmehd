# Envoyer les e-mails de compte

L'app envoie deux e-mails, par Supabase : la confirmation du compte et le lien « Mot de passe oublié ». Le service d'envoi fourni par Supabase n'écrit qu'aux membres du projet, 2 e-mails par heure. Pour de vrais utilisateurs, il faut brancher un service d'envoi (SMTP). Ce guide utilise **Brevo** : 300 e-mails par jour gratuits, sans carte bancaire.

## 1. Ramener les liens dans l'app

Supabase > **Authentication > URL Configuration** :

- **Site URL** : `chichaaroundme://confirmation`
- **Redirect URLs** : ajouter `chichaaroundme://confirmation`

Les deux e-mails utilisent cette même adresse.

## 2. Préparer Brevo

1. Créez un compte sur [brevo.com](https://www.brevo.com/fr/).
2. Ouvrez **Senders, Domains & Dedicated IPs** (Expéditeurs, domaines et IP dédiées).
   - **Avec un nom de domaine (conseillé)** : ajoutez-le, copiez les enregistrements DNS donnés par Brevo chez votre hébergeur de domaine, puis créez l'expéditeur `no-reply@votredomaine.fr`. La vérification peut prendre 24 à 48 heures.
   - **Sans nom de domaine (pour tester)** : ajoutez votre adresse Gmail comme expéditeur et validez-la. Brevo remplace alors l'adresse affichée par une adresse à lui en `t-sender-sib.com`. Brevo présente cela comme une solution provisoire.
3. Ouvrez **Settings > SMTP & API**, onglet **SMTP**, et cliquez sur **Generate SMTP key**. Copiez la clé : c'est un mot de passe, ne la mettez ni dans le code ni dans une conversation. Ne prenez pas une « API key », elle ne marche pas ici.

## 3. Brancher Brevo sur Supabase

Supabase > **Authentication > Emails > SMTP Settings**, activez **Enable custom SMTP** :

| Champ | Valeur |
| --- | --- |
| Sender email | l'expéditeur validé dans Brevo, à l'identique |
| Sender name | `Chicha Around Me` |
| Host | `smtp-relay.brevo.com` |
| Port | `587` |
| Username | l'identifiant SMTP affiché par Brevo (en général votre e-mail de connexion) |
| Password | la clé SMTP |

Enregistrez. La limite passe à 30 e-mails par heure ; elle se règle dans **Authentication > Rate Limits**.

Si Brevo propose le suivi des clics pour ces e-mails, désactivez-le : il réécrit les liens, et ils ne marchent plus.

## 4. Mettre les e-mails en français

Supabase > **Authentication > Emails > Templates**. Sur un projet gratuit récent, cette page n'est modifiable qu'après l'étape 3.

**Confirm signup** (confirmation du compte)

Objet : `Confirmez votre adresse e-mail`

```html
<h2>Bienvenue sur Chicha Around Me</h2>
<p>Pour activer votre compte, ouvrez ce lien sur le téléphone où l'app est installée :</p>
<p><a href="{{ .ConfirmationURL }}">Confirmer mon adresse</a></p>
<p>Si vous n'avez pas créé de compte, ignorez cet e-mail.</p>
```

**Reset password** (mot de passe oublié)

Objet : `Choisissez un nouveau mot de passe`

```html
<h2>Mot de passe oublié</h2>
<p>Ouvrez ce lien sur le téléphone d'où vous avez fait la demande :</p>
<p><a href="{{ .ConfirmationURL }}">Choisir un nouveau mot de passe</a></p>
<p>Si vous n'avez rien demandé, ignorez cet e-mail : votre mot de passe ne change pas.</p>
```

## 5. Vérifier

Il faut une version de l'app qui contient « Mot de passe oublié ? ».

1. Créez un compte avec une adresse qui n'est **pas** membre du projet Supabase, puis ouvrez le lien sur le téléphone : l'app s'ouvre sur « Bienvenue ! ».
2. Déconnectez-vous, touchez « Mot de passe oublié ? », ouvrez le lien : l'app demande un nouveau mot de passe.

Si rien n'arrive, regardez les indésirables, puis les journaux d'envoi de Brevo et **Authentication > Logs** dans Supabase.

Une fois Brevo branché, ajoutez-le à la politique de confidentialité (`src/app/infos/confidentialite.tsx`) : il reçoit l'adresse e-mail des membres.

Sources : [Supabase, SMTP](https://supabase.com/docs/guides/auth/auth-smtp), [Supabase, modèles d'e-mails](https://supabase.com/docs/guides/auth/auth-email-templates), [Brevo avec Supabase](https://developers.brevo.com/docs/supabase-smtp-integration), [Brevo, adresses gratuites](https://help.brevo.com/hc/en-us/articles/14925263522578).
