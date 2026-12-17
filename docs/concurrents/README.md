# Concurrents d'Ecarto (recherche du 17/12/2026)

Sources : sites des éditeurs (contenu commercial, non vérifié de façon indépendante).
Captures : `epump.png`, `kolonell.png`. Pesapal et Qashier n'ont pas pu être photographiés
(page incomplète, protection anti-robots).

| Acteur | Pays / marché | Ce qu'il propose | Différence avec Ecarto |
|---|---|---|---|
| **Epump** (epump.africa) | Nigeria, Afrique de l'Ouest | Logiciel en ligne : suivi des pompes, des stocks en cuve, des ventes et des paiements en temps réel, application mobile. Vente par « Contact Sales ». | Plutôt orienté matériel connecté aux pompes. Rapprochement par poste et par pompiste non confirmé. |
| **Pesapal PFMS** (pesapal.com) | Kenya, Afrique de l'Est | Paiements (M-Pesa, carte) et « digitaliser votre station » ; rapprochement pompe/cuve présenté comme mensuel. | Centré paiement ; contrôle mensuel, pas chaque soir. |
| **Kolonell** (kolonell.com) | Afrique francophone (articles Kinshasa, Bamako, Douala) | Développement sur mesure ; recommande un rapprochement quotidien index/jauge/caisse, alerte au-delà de 0,5 % d'écart, saisie hors ligne. Coût annoncé : 20 à 50 millions FCFA. | Projet sur mesure coûteux ; Ecarto est un abonnement prêt à l'emploi. |
| **Qashier** | Asie | Relie distributeurs, mesures de cuve et écarts dans un « jour d'exploitation ». | Hors Afrique. |
| **Gilbarco COMPASS** | International | Jaugeurs automatiques et contrôleurs de piste. | Matériel cher ; Ecarto marche avec une saisie au téléphone. |
| **Petrosoft**, **RSMS (Microsoft Dynamics 365)** | International | Gestion de station complète, postes, écarts. | Logiciels lourds, pensés pour les grands réseaux. |

## Ce qu'on en retient pour Ecarto
1. **Le hors ligne est attendu** : tous les acteurs africains le mettent en avant (réseau 3G irrégulier). C'est la prochaine étape logique (PWA + file d'attente).
2. **Seuil d'alerte en %** : 0,5 % du volume vendu revient souvent. Ecarto a déjà `seuil_cuve_pct = 0,50` par défaut.
3. **Rapport par pompe et par pompiste, à chaque poste** : c'est la promesse d'Ecarto ; Pesapal ne le fait que chaque mois.
4. **Prix** : un sur-mesure coûte des dizaines de millions ; un abonnement à 40 $ par station et par mois est un argument fort.
