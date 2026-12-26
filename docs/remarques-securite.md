# Remarques de sécurité · Ecarto

Suivi des remarques de la revue de sécurité (23 au 25/12/2026). Aucune clé ni adresse personnelle dans ce fichier.

## Fait et en ligne

| Sujet | Ce qui a été fait |
|---|---|
| Base de données | RLS sur chaque table (4 policies), vues `security_invoker`, aucune fonction `security definer` ouverte, bucket photos privé, rôle `anon` sans droits. |
| Mot de passe des pompistes | HMAC-SHA256 avec `POMPISTE_SECRET` (variable Vercel), migration automatique des anciens comptes. |
| Connexions | Blocage 15 min après 5 échecs, 1 h après 10 (`tenter_connexion`, sous verrou). Limite par IP : bureau 20/15 min, pompistes 30/15 min, inscription 3/h. |
| Redirection après connexion | Liste blanche de chemins internes (`cheminSur`), testée contre les redirections ouvertes. |
| Mot de passe provisoire | Bloqué par le proxy et par chaque action serveur. Mot de passe fort : 12 caractères, majuscule, minuscule, chiffre, symbole. |
| Changement de mot de passe | L'ancien mot de passe (ou code) est exigé hors mot de passe provisoire ; 10 essais par quart d'heure ; autres appareils déconnectés. |
| Inscription publique | Champ piège + jeton signé (5 s à 24 h) au lieu d'un captcha. Aucune indication qu'un compte existe déjà (l'équipe est alertée). |
| Validation des entreprises | Vérification par appel, WhatsApp ou e-mail ; case « J'ai vérifié » obligatoire, revérifiée par le serveur. |
| En-têtes HTTP | CSP stricte, `frame-ancestors 'none'`, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, HSTS. |
| Saisies | Longueurs limitées côté serveur, liens `tel:` et `wa.me` réduits aux chiffres, HTML des e-mails échappé. |
| Dépendances et historique | `npm audit` : 0 vulnérabilité ; aucun secret dans l'historique Git. |

## À faire par le propriétaire

1. **Supabase → Authentication → Sign In / Providers → Email** : activer « Prevent use of leaked passwords » (souvent réservé à l'offre Pro). Seul avertissement restant du conseiller de sécurité Supabase.
2. ✅ (26/12/2026) **Resend** : créer une clé API (« Sending access ») et l'ajouter dans Vercel sous `RESEND_API_KEY` pour recevoir les alertes d'inscription et les messages du formulaire de contact. Facultatif : `EMAIL_ALERTES`, `WHATSAPP_ALERTE_TELEPHONE`, `WHATSAPP_ALERTE_CLE`.
3. ✅ (26/12/2026) **Domaine** : `ecartotec.com` vérifié dans Resend (expéditeur `alertes@ecartotec.com`), `CRON_SECRET` ajouté pour le rapport du soir.

## Reste ouvert (choix assumés)

- ✅ (26/12/2026) **Vérification de l'e-mail par lien** à l'inscription (migration 0014, `/verifier-email`). Elle complète, sans la remplacer, la vérification par appel avant d'accepter.
- **Cookies de session lisibles par le navigateur** : fonctionnement normal de Supabase, nécessaire au temps réel ; risque réduit par la CSP.
- **Blocage d'une entreprise expirée ou suspendue** : décision commerciale à prendre.
- **Captcha** : à ajouter seulement si des abus apparaissent malgré le jeton et les limites.
