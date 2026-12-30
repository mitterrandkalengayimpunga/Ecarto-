# Ecarto · Règles du projet

Ecarto détecte les écarts dans les stations-service : index des pompes, jauge des cuves et caisse de chaque vendeur, comparés à chaque poste. Le cahier des charges fait foi : `docs/cahier-des-charges.md`. Les prompts de construction : `docs/prompts.md`.

## Stack
- Next.js 16 (App Router, `src/`), React 19, TypeScript strict, Tailwind 4.
- Next.js 16 diffère des versions connues : lire `node_modules/next/dist/docs/` avant d'utiliser une API. Le middleware s'appelle `src/proxy.ts`.
- `cacheComponents` est volontairement désactivé : données confidentielles et propres à chaque utilisateur, rien n'est mis en cache côté serveur.
- Supabase (Postgres, Auth, Storage) via `@supabase/ssr`. Clients : `src/lib/supabase/client.ts` (navigateur), `server.ts` (serveur).
- Hébergement Vercel, domaine `ecartotec.com` (www redirigé ; `ecarto.vercel.app` reste actif). Téléphone d’abord : Android d'entrée de gamme, réseau faible.

## Règles absolues
1. **Aucune clé** dans le code, les commits ou la conversation. Les variables sont dans `.env.local` (local) et dans Vercel (production). Modèle : `.env.example`.
2. La clé secrète Supabase (`SUPABASE_SECRET_KEY`) ne sert que dans du code serveur marqué `import "server-only"`. Jamais de préfixe `NEXT_PUBLIC_`.
3. **Les droits se décident dans la base** (RLS + triggers), jamais seulement en cachant un bouton. Une page interdite ne reçoit aucune donnée.
4. RLS activée sur **chaque** table, 4 policies (select, insert, update, delete), `with check` sur insert et update.
5. Les fonctions de contrôle des droits sont `security definer`, `set search_path = ''`, dans le schéma `prive` (non exposé par l'API).
6. Une migration appliquée ne se modifie plus : on en écrit une nouvelle (`supabase/migrations/000N_nom.sql`), commentée en français.
7. Les écarts ne se stockent pas, ils se calculent (vues `security_invoker = true`).
8. Montants en entiers (francs). Litres en `numeric(12,2)`.
9. Un poste clôturé ne se modifie plus, même par la direction. Le journal d'audit ne se modifie ni ne s'efface.
10. Un membre n'est jamais supprimé : il est désactivé.

## Rôles
- Terrain : `vendeur` (ses propres saisies), `chef_site` (sa station).
- Direction : `comptable` (« comptable général »), `directeur_financier`, `directeur_general` (toute l'entreprise, mêmes droits).
- `agent_comptable` (subalterne du comptable) : sans station propre, suit en LECTURE SEULE les stations que la direction lui affecte (table `stations_suivies`, fonction `prive.suit_station`). Ne lit ni le journal ni les rapports. Les policies de lecture utilisent `suit_station`, celles d'écriture restent sur `est_direction`.
- Équipe Ecarto : table `operateurs` (ajout à la main en SQL). Espace `/administration` : inscrit une entreprise cliente et son directeur général (compte créé par le serveur avec la clé secrète, mot de passe provisoire à changer à la première connexion). Un opérateur ne voit aucune donnée de vente.

## Accueil et inscription en ligne (migration 0008)
- L'accueil (`/`) ouvre un panneau par-dessus la bannière : `?acces=connexion` (pompiste ou bureau) ou `?acces=inscription`. Simples liens, marche sans JavaScript (`src/components/acces/`).
- Demande d'inscription publique (`src/app/actions/inscription.ts`) : raison sociale, forme juridique, RCCM (obligatoire), Id. Nat., NIF, siège, province, contacts, nombre de stations, offre, directeur général. Enregistrée par le serveur seul dans `demandes_inscription`.
- Compte de connexion = celui de l'ENTREPRISE (migrations 0009, 0010) : e-mail professionnel de l'entreprise (`demandes_inscription.email`, messageries gratuites refusées, `estEmailProfessionnel`) + mot de passe fort choisi à la demande (12 caractères, majuscule, minuscule, chiffre, symbole ; `criteresMotDePasse`, même règle navigateur et serveur). Le compte Auth est créé au dépôt mais BLOQUÉ (`ban_duration`), lié par `dg_user_id` ; à l'acceptation il devient `directeur_general`. Ecarto ne stocke jamais le mot de passe. L'e-mail du directeur est un contact facultatif.
- L'équipe Ecarto la traite dans `/administration` : accepter (compte débloqué + `accepter_demande`, tout ou rien ; anciennes demandes sans compte : mot de passe provisoire) ou refuser avec un motif (compte bloqué supprimé). Une seule demande en attente par RCCM ; un RCCM ne s'inscrit qu'une fois.
- Panneau clair, une colonne, en-tête clair (photo de station prévue, à fournir) ; inscription en 3 étapes (entreprise, siège et activité, compte) ; boutons connexion/inscription en bas.

## Pages publiques (migration 0013)
- Cadre commun `src/components/site/cadre.tsx` : `EnTeteSite` (onglets Accueil, Fonctionnement, Offres, À propos, Contact ; menu `<details>` sur téléphone), `BarreLaterale` (sommaire en carte, sans titre « Sur cette page », + raccourcis, collante), `CorpsPage`, `BandeauPage` (titre + `accent` ambre + `illustration` facultative à droite), `TitreSection` (surtitre ambre + titre), `AppelFinal` (bloc bleu inscription/contact), `PiedDePage`. Illustrations des bannières : chiffres marqués « exemple », rien d'inventé sur l'entreprise. Pages : `/`, `/fonctionnement`, `/offres`, `/a-propos`, `/contact`, `/verifier-email` (publiques dans le proxy).
- Accueil volontairement court : en-tête (onglets seuls, `actions={false}`), bannière plein écran avec les boutons, pied de page. Le contenu détaillé est sur les pages des onglets. Pied de page : présentation + colonnes Produit, Ecarto, Accès.
- `/contact` : formulaire (champ piège + jeton signé « contact », 5 messages/h par IP) → table `messages_contact` (serveur seul) + alerte à l'équipe ; lus et marqués « traité » dans `/administration`. Coordonnées affichées si `NEXT_PUBLIC_CONTACT_TELEPHONE` / `NEXT_PUBLIC_CONTACT_EMAIL` sont définies.
- Remarques de sécurité suivies dans `docs/remarques-securite.md`.

## Application installable (PWA)
- `src/app/manifest.ts` (nom, couleurs, icônes `public/icones/`, raccourcis Connexion/Inscription), `src/app/apple-icon.png` (iPhone), `appleWebApp` dans `layout.tsx`.
- `public/sw.js` : ne garde AUCUNE page contenant des données ; seulement `/saisie` (statique, sans donnée), les fichiers `/_next/static` et `public/hors-ligne.html` (affichée sans réseau pour les autres pages). Exclu du proxy, servi sans cache (`next.config.ts`). Changer `VERSION` pour forcer une mise à jour.
- `src/components/application/installation.tsx` : enregistre le service worker (production), `BandeauInstallation` (layout, toutes les pages ; Android/ordinateur : bouton « Installer » via beforeinstallprompt ; iPhone : geste Partager → Sur l’écran d’accueil ; « Plus tard » = 14 jours) et `LienInstallation` (pied de page).

## Saisie du terrain hors ligne (`/saisie`)
- Page STATIQUE sans aucune donnée dans son HTML (`src/app/saisie/page.tsx` → `src/components/terrain/`) : le service worker la garde, avec les fichiers `/_next/static` qu'elle charge, pour l'ouvrir sans réseau. Liens vers elle en `<a>` (pas `Link`). Bouton « Saisir » sur `/mon-service` et `/ma-station`, raccourci du manifeste.
- Pompiste : index de début et de fin + photo de chaque pistolet affecté (photo obligatoire, compressée ~200 Ko, `src/lib/terrain/photo.ts`), montants par moyen de paiement, « Rendre ma caisse ». Le service s'ouvre à la première saisie d'index. Chef de site : ouvrir un poste, affecter (select par pistolet), jauges ouverture/fermeture (litres estimés par le barème, la base recalcule), livraisons, caisses des pompistes, clôture (conditions affichées).
- Copie locale par compte dans IndexedDB `ecarto-terrain` (`src/lib/terrain/idb.ts`) : `donnees` (ce que la RLS laisse lire, rechargé depuis Supabase seulement quand la file est vide), `operations` (file d'attente ordonnée), `photos`. Effacée à la déconnexion depuis `/saisie` (la file est gardée).
- Envoi (`src/lib/terrain/synchro.ts`) : client Supabase du navigateur, RLS. Identifiants créés sur le téléphone (`id` = `client_uuid`) ; upsert « merge » (relevé, encaissement, jauge, affectation sur `poste_id,pistolet_id`) ou « ignore » (poste, service, livraison) ; remise et clôture par `update … where statut = en_cours/ouvert` (renvoi sans effet). Photos envoyées avant le relevé (409 = déjà là). Réseau absent → on réessaie (retour du réseau, page visible, toutes les 30 s) ; session expirée → bandeau « reconnectez-vous » ; refus de la base → saisie marquée refusée, visible, retirable. Testé dans `supabase/tests/saisie_hors_ligne.sql` (chaque opération rejouée).
- Réglages par la direction : `/stations/[id]` (cuves + barème « cm litres » par ligne, pistolets + index + valeur max, hors service) et prix du litre sur `/stations` (`fixerPrix`, upsert sur entreprise/produit/date).
- Copie locale remise à jour toutes les 30 s (page visible, file vide) : nouvelle affectation, passage à zéro signalé…
- Passage à zéro du compteur : le chef le signale dans « Caisses des pompistes » (op `remise_zero`, pistolet avec valeur max) ; le pompiste peut alors saisir une fin plus petite. Le relevé s'envoie par `update` d'abord, `upsert` seulement s'il n'existe pas (le trigger d'insertion contrôlerait la ligne proposée sans le signal).
- Téléphone partagé : « Changer de pompiste » (`changerDePompiste`, avec réseau) → connexion pompiste puis retour à `/saisie` (`suite=/saisie`). Les saisies en attente d'un autre compte restent sur le téléphone (bandeau) et partent quand il se reconnecte.

## Alertes et vérification des inscriptions
- Nouvelle demande → `alerterNouvelleDemande` (`src/lib/notifications.ts`, après la réponse) : e-mail Resend aux admins et opérateurs (ou `EMAIL_ALERTES`), expéditeur `EMAIL_EXPEDITEUR` (`alertes@ecartotec.com`, domaine vérifié dans Resend, région eu-west-1, DNS dans Vercel), sinon l'expéditeur de test Resend ; WhatsApp facultatif par CallMeBot (`WHATSAPP_ALERTE_TELEPHONE`, `WHATSAPP_ALERTE_CLE`).
- Vérification de l'e-mail (migration 0014) : après la demande, lien signé envoyé à l'e-mail de l'entreprise (`src/lib/verification-email.ts`, HMAC `POMPISTE_SECRET` sur id + e-mail + horodatage, 7 jours, rien de stocké). `/verifier-email` (publique) affiche un BOUTON de confirmation (les antivirus de messagerie ouvrent les liens tout seuls) → `email_verifie_le`, limite 20/15 min par IP. `/administration` montre « E-mail confirmé » ou « Renvoyer le lien ». Le lien ne remplace pas l'appel avant d'accepter.
- `/administration` : boutons WhatsApp (message prérempli), Appeler, E-mail pour vérifier ; case « vérifiée » obligatoire (revérifiée par le serveur) avant d'accepter ; après acceptation, boutons pour prévenir l'entreprise.
- Le propriétaire est aussi opérateur (table `operateurs`), sinon `/administration` lui est refusée.

## Espace admin du propriétaire (migration 0011)
- `/admin` : vue d'ensemble, entreprises (recherche, filtres, tri, 25 par page, export CSV), fiche entreprise, abonnements (revenu mensuel ESTIMÉ), paiements, journal. `/administration` reste pour les demandes d'inscription.
- Accès : table `admins` (ajout à la main en SQL, personne ne la lit depuis le site), `est_admin()`. Trois portes : proxy (session), `exigerAdmin()` dans le layout et chaque lecture (non-admin = 404), `adminConnecte()` dans chaque action ; la base revérifie dans `admin_*`.
- Lectures et actions avec la clé secrète (`src/lib/admin/donnees.ts`, `src/app/admin/actions.ts`) : sans `SUPABASE_SECRET_KEY`, l'admin affiche « Clé secrète absente ».
- Abonnement : 14 jours d'essai à la création de l'entreprise ; 40 $/station/mois (plan Station), 60 $ (Réseau) ; « Activer 30 jours » exige la référence du paiement (unique par moyen) et écrit `paiements` + `journal_admin` (immuable). Prolonger (motif), changer de plan, suspendre (motif).
- `membres.derniere_activite` notée après la réponse par `exigerRole()` (au plus toutes les 5 min).
- Pas encore de blocage d'une entreprise expirée ou suspendue : à décider.

## Connexion des pompistes (migration 0007)
- Pas d'e-mail : code entreprise (`entreprises.code_connexion`, 6 caractères, fixe) + matricule (fixe) + code personnel à 6 chiffres. Lien : `/connexion?entreprise=CODE`.
- Compte Supabase Auth à adresse technique (`src/lib/pompiste.ts`), jamais d'envoi vers elle. Blocage 15 min après 5 échecs, 1 h après 10 (`connexions_echouees`, `tenter_connexion`, fonctions réservées au serveur).
- La direction crée le pompiste dans `/equipe` (code provisoire affiché une fois), donne un nouveau code, change la station. Premier accès : `/mot-de-passe` demande un code à 6 chiffres.

## Sécurité (revue du 23/12/2026, migration 0012)
- Mot de passe Supabase d'un pompiste = HMAC-SHA256(`POMPISTE_SECRET`, code entreprise:matricule:code) (`src/lib/pompiste.ts`). Sans la variable : ancienne forme. Un compte ancien passe à la nouvelle forme à sa première connexion réussie. Ne jamais changer `POMPISTE_SECRET` une fois en place.
- Connexion pompiste : `tenter_connexion` compte l'essai AVANT la tentative, sous verrou (5 échecs → 15 min, 10 → 1 h).
- Limite par IP (`src/lib/limites.ts`, table `essais_ip`, empreinte SHA-256, jamais l'adresse) : connexion bureau 20/15 min, pompistes 30/15 min, inscription 3/h.
- Redirection après connexion : liste blanche de chemins internes (`cheminSur`).
- Mot de passe provisoire : bloqué par le proxy ET par `exigerRole` / `lireSessionActive` (actions serveur).
- En-têtes (`next.config.ts`) : CSP, frame-ancestors 'none', X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy, HSTS. Une nouvelle source externe (image, API) doit être ajoutée à la CSP.
- Changer son mot de passe (`/mot-de-passe`, clé dans l'en-tête) : l'ancien mot de passe (ou code) est exigé hors mot de passe provisoire, vérifié par un client jetable ; limite 10/15 min par IP ; les autres appareils sont déconnectés.
- Inscription : champ piège `site_web` + jeton signé (`src/lib/anti-robot.ts`, 5 s à 24 h) au lieu d'un captcha. Adresse déjà liée à un compte : même réponse qu'une réussite (aucune énumération), l'équipe Ecarto est alertée.
- Reste à faire : réglages Supabase Auth dans le tableau de bord (mots de passe fuités, réauthentification).

## Interfaces par rôle (jour + 7 derniers jours)
- Vendeur → `/mon-service`, chef de site → `/ma-station`, direction et agent comptable → `/tableau-de-bord` (+ `/equipe` et `/stations` pour la direction, liens via `liensNavigation`). `exigerRole()` (src/lib/membre.ts) renvoie chacun vers la sienne.
- `/equipe` : la direction ajoute comptable, agents comptables, chefs de site, directeurs (compte créé par le serveur, mot de passe provisoire), affecte les stations des agents, désactive un membre.
- Temps réel : `src/components/en-direct.tsx` (Supabase Realtime, publication `supabase_realtime`, RLS appliquée à chaque abonné) rafraîchit la page ; fil d'activité de la direction tiré de `journal_audit` (`src/lib/activite.ts`).
- Données : `src/lib/tableau.ts`, lues au nom de l'utilisateur (la RLS limite). Graphiques SVG sans bibliothèque : `src/components/graphiques.tsx`.
- Un composant client ne reçoit pas de fonction : passer un nom de format (`src/lib/formats.ts`).

## Rapport du soir par e-mail
- Tâche planifiée Vercel (`vercel.json`, 20 h UTC = 21 h Kinshasa) → `/api/taches/rapport-du-soir`, protégée par `CRON_SECRET`.
- Envoi par Resend (`RESEND_API_KEY`, `EMAIL_EXPEDITEUR` sur un domaine vérifié) au directeur général et au directeur financier.
- `rapports_envoyes` empêche un double envoi ; `?date=AAAA-MM-JJ` pour un rattrapage. Contenu : `src/lib/rapport.ts`.
- Écart au cahier des charges : l'envoi automatique était prévu en v1.1, avancé à la demande du porteur du projet.

## Conventions
- Code, tables, colonnes, routes et textes de l'interface en français.
- Police : Geist (`next/font/google`, `src/app/layout.tsx`), chiffres en `tabular-nums`.
- Typographie française dans les textes affichés : apostrophe ’, espace insécable avant « : » et à l'intérieur des « », espace fine insécable avant ; ! ?, points de suspension …
- Pas de « (s) » : `nombreDe(n, "poste")` et `accord(n, "jour", "jours")` (`src/lib/formats.ts`), 0 et 1 au singulier.
- Admin : composants communs dans `src/components/admin/ui.tsx` (EnTetePage, Section, CarteChiffre, EtatVide, Initiales, Barres) et `styles.ts` ; icônes lucide-react 16 px trait 1.75 ; une seule couleur d'action (bleu marque), l'ambre pour signaler.
- Avant de finir une tâche : `npm run verifier` (lint, types, build) doit passer.
- Tests SQL : `npm run test:sql` (Postgres local jetable, jamais la production). Toute nouvelle règle de droit ou de calcul ajoute son test dans `supabase/tests/`.
- PL/pgSQL évalue toute une condition : pas de `if tg_table_name = 'x' and new.colonne …` quand la colonne n'existe pas sur toutes les tables du trigger. Imbriquer les `if`.
- Après une migration appliquée : régénérer `src/lib/types.ts`.
