# Change Log

Tous les changements notables seront documentés dans ce fichier.

Le format est basé sur [Keep a Changelog](http://keepachangelog.com/)
et le versionnement se base sur [Semantic Versioning](http://semver.org/).

## [Unreleased]

### Changed

## [0.4.8] - 2026-12-21

### Security

- Mise à jour Node.js : reconstruction de l'image Docker sur l'image de base `node:lts-alpine` à jour, sans modification du code

## [0.4.7] - 2026-11-12

### Security

- Correctifs de sécurité (CVE) : reconstruction de l'image Docker sur l'image de base `node:lts-alpine` à jour, sans modification du code (même commit que la 0.4.6)

## [0.4.6] - 2026-11-10

### Security

- compression HTTP : toutes les réponses sont désormais compressées (`threshold: 0`) et la configuration cherche à forcer gzip à la place de brotli (#452)

### Documentation

- Changelog : mise à jour du CHNAGELOG.md (#453)

## [0.4.5] - 2026-10-23

### Security

- Mise à jour Node.js (CVE-2026-111497)
- Mise à jour de sécurité des packages (`package-lock.json`) et liste blanche des scripts d'installation (`allowScripts` : bcrypt, sharp, esbuild) (#451)

## [0.4.4] - 2026-10-13

### Added

- `referer` optionnel pour la compatibilité avec les applications mobiles, et ajout d'un champ `appId` dans la session pour l'identifier (#440)
- `appId` ajouté à la liste des champs renvoyés par `getSession`
- documentation JSDoc du backend (#426)
- documentation (#424) : prise en main, API challenge, accès admin, séquence de validation, schéma applicatif, MongoDB, configuration ; cycle de vie de l'objet session
- scripts d'initialisation (seed) pour MongoDB et S3 (`src/jobs/seed-mdb.js`, `src/jobs/seed-s3.js`) (#424)

### Changed

- spécification OpenAPI : `tileCoord` et les champs associés sont déplacés sous `kingpin`, corrections diverses de la spécification (#414)
- recréation du compose local pour le développement
- mise à jour de la documentation open source du projet (#439)
- tests fonctionnels mis à jour selon les règles `referer` / `appId`

### Fixed

- lib : la promesse `_challengeLoadingPromise` est réinitialisée après un échec, et `Challenge.challenges` n'est renseigné qu'après un chargement complet (#427)
- filtre `fields` adapté aux champs de type tableau (filtre `apiKey` cassé) (#429)
- collision entre noms de modèles et propriétés de type tableau : les modèles et fonctions associées utilisent désormais une `Map` (#433)
- correction du workflow de vérification du `referer`

## [0.4.3] - 2026-09-25

### Fixed

- autorisation de `localhost` comme FQDN (#436)

## [0.4.2] - 2026-08-07

### Fixed

- correction du calcul de `realIp` sur l'ensemble du projet

## [0.4.1] - 2026-07-10

Un tag intermédiaire `0.4.1` (2026-07-03) contient uniquement la 0.4.0 et les correctifs de la 0.3.2.

### Added

- mode DSFR (#334, #398)

### Changed

- amélioration de la configuration PurgeCSS pour le thème sombre (#400)
- intègre les correctifs de la [0.3.2]

### Fixed

- suppression du contour au focus dans le thème sombre (#400)
- corrections de lint sur plusieurs fichiers

## [0.4.0] - 2026-06-19

La 0.4.0 n'intègre pas les correctifs de la 0.3.2, publiée ensuite : ils arrivent avec la 0.4.1.

### Added

- ajout d'un callback `cancel` sur la fermeture du GéoCaptcha (#381, #397)
- ajout du mode fallback (optionnel) pour distribuer des challenges pré-conçus (kingpin et quiz) en cas de perte de connexion BDD/S3 (#394)
- tests end-to-end de l'intégration front avec Cypress (#388)

### Changed

- les images du challenge ne sont plus dessinées dans un canvas, mais utilisées en Blob URL (fix #342)

### Fixed

- correction du calcul de cursor dans la pagination des routes admin pour cuser, session et kingpin : `updatedAt` est un objet `Date` et non une chaîne (#390, #395)
- meilleure détection du webp (fix #362)
- script `test-all`

## [0.3.2] - 2026-06-30

### Fixed

- utilisation de l'en-tête `X-Original-Forwarded-For` (Ubika) lorsqu'il est présent (#401)
- UI : fermeture du bloc de vérification si une erreur survient après la soumission (#401)

## [0.3.1] - 2026-04-07

### Changed

- documentation mise à jour suite aux derniers changements (`CONTAINER_MODE` et `compose-local.yaml`), précisions sur le fichier `initiate.env` (#378)
- enrichissement des tests fonctionnels kingpin et quiz sur le contenu du payload (avec et sans réponse, réponses fausses, honeypot)
- CI : workflow de test en matrice sur Node 22 LTS et Node 24 LTS

### Fixed

- correction d'un bug qui faisait réussir un challenge sans proposer les bons paramètres : payload sans champ `angle` ou avec un `angle` non entier (#379, #380)
- mot-clé `image` inapproprié dans les fichiers compose

## [0.3.0] - 2026-03-09

### Added

- fonction de pagination sur les routes admin / cuser, session et kingpin. La pagination est basée sur le champ `updatedAt` présent sur toutes les collections MongoDB, avec un curseur de type timestamp (#314, #365, #372, #375)
- une variable d'environnement **CONTAINER_MODE** permet de définir les routes à activer lors du démarrage de l'application ('admin','api','doc','both'). Par défaut, toutes les routes sont actives (#346)
- `operationId` dans la spécification OpenAPI et tableau des codes de retour HTTP de l'API
- tests des routes admin (cuser, kingpin, session)
- fichier `compose-local.yaml` pour tester l'image API locale dans Docker compose
- déclenchement manuel (`workflow_dispatch`) du workflow de construction de l'image Docker

### Changed

- abandon de swagger-jsdoc et swagger-ui-express qui semblent abandonnés
- création de la documentation /api-doc avec swagger-ui-dist et une fonction build dédiée (npm build api-doc) (#353, #356)
- remplacement de MinIO community edition par Garage HQ suite à l'arrêt de l'éditeur : https://cto-externe.fr/actualites-infrastructure/minio-migration-garage/ (#348, #351)
- Docker compose découpé en backends et middlewares
- refonte et sécurisation du Dockerfile (#346)
- mise à niveau du code source avec la documentation OpenAPI
- suppression de la déclaration du PORT dans l'image Docker (#359, #367)

### Fixed

- correction de la sauvegarde du nouveau hash de APIKEY sur la route /renew (#373)

## [0.2.0] - 2025-11-19

### Breaking change

- La création d'un cuser nécessite une liste de referer (tableau), même s'il n'y en a qu'un seul (#301, #309)
- Les variables d'environnement API_STATIC_ENDPOINT et API_URL ne sont plus utilisées
- mise à jour partielle d'un cuser : `PUT` renvoie `204` au lieu de `200` en cas de succès, et le champ `unattendedField` est renommé `unexpectedField` (#294, #320)
- la racine `/` de l'API ne sert plus le guide utilisateur mais un message JSON

### Added

- route `POST /admin/cuser/{appId}/renew` pour renouveler l'apiKey d'un utilisateur (#335)
- lib: gestion des erreurs images + incite user à utiliser a11y (fix #236)
- lib: création de 2 fichiers lib différents (avec et sans polyfill) (fix #275)
- lib: curseur « grab » adapté
- revue de la documentation d'installation via docker compose
  - reprise de env.default avec les variables nécessaires
  - typos dans la documentation
  - la page démo ne dépend plus de l'API et peut être déployée séparément (#295)
- construction de scénario de test de charge (#111, #296)
  - construction d'une configuration Gatling (cf. [documentation des tests de performance](./doc/performance.md))
  - utilisation du SDK Javascript pour s'intégrer au projet GeocaptchaAPI
  - déploiement des injecteurs dans GKE sous forme de jobs

### Changed

- lib: utilisation d'une classe .visually-hidden
- lib: remplacement des aria-live=assertive par role=status|alert (fix #210)
- lib: simplification des chemins SVG (réduction de la taille des fichiers)
- modification cusers :
  - le champ referer est maintenant de type Array pour autoriser le même cuser à gérer plusieurs applications différentes, exemple : referer = ["https://app.net/", "https://app.com", "app.net:8000"]
  - le(s) referer(s) sont nettoyés avant d'être enregistrés dans Mongo via la fonction cleanReferer
  - erreurs distinctes à la création d'un cuser si `appId` est absent ou fait moins de 5 caractères
- intégration de la réponse utilisateur dans la session (#308, #310)
- uniformisation et simplification de la gestion du API_ENDPOINT (une seule variable d'environnement)
- compose file : passage sur une image minio officielle en lieu et place de l'image Bitnami suite au changement de politique de Bitnami, impliquant des modifications mineures dans le compose et les entrypoints.
- passage à Node 22

### Fixed

- lib: empêche la fermeture du dialog pendant un attempt (fix #300)
- le champ `available` d'un challenge passe à false dès qu'une tentative (attempt) a été réalisée (#283, #302)
- double envoi d'en-têtes sur la route `/` (#326)
- workflow GitHub des tests (#318, #319)
- problèmes de configuration ESLint (#312, #313)
  - reprise avec les plugins Prettier et Mocha et application de la configuration recommandée par ESLint
  - retour de la limite des lignes à 120 caractères

### Security

- passage de form-data 4.0.2 à 4.0.4 (CVE-2025-7783) et mise à jour des packages (#303, #304)
- offuscation de l'apiKey générée à la création d'un cuser et dans `verifyKey`
- `ADMIN_API_KEY` masquée et mots de passe des cusers retirés des logs (#316, #317)

## [0.1.2] - 2025-07-09

### Added

- remise en place des tests fonctionnels (#272, #285)
  - utilisation de Mocha / Sinon en attendant l'intégration de Cucumber
  - routes Health et Challenge (Kingpin et Quiz)

### Fixed

- ajout de l'option Express `trust proxy` pour récupérer la bonne IP cliente derrière un proxy
- suppression de la seconde déclaration de la variable `app`
- `/api/v1` est redirigé vers la page démo

## [0.1.1] - 2025-07-08

### Added

- mise en place du framework pino pour les LOG (#264, #271)
  - passage au JSON pour tous les logs
  - niveau de log `stat` dédié aux statistiques
  - pino-pretty pour les logs en développement (`npm run api-dev`)
- offuscation des secrets dans les LOG (mode redacted de pino), y compris `x-api-key` dans les en-têtes (#265, #284)
- variable d'environnement pour publier ou non les pages de démo (#255)
- fichier `env.default` pour l'exécution en local de l'API
- premier test Cucumber

### Fixed

- lib: exécute la fonction de callback (onSubmit) en async pour gérer les erreurs (fix #276, #278)
- licence correcte dans `package.json` (fix #240, #279)
- version dans `package.json` (#257, #280)
- API et page démo fonctionnent ensemble (#282)
- Swagger non fonctionnel : route api-doc avec `/api/v1` écrit en dur, `securitySchemes` (#262, #263)
- erreur de lancement de l'API en suivant la documentation `deploy-docker.md` (#259, #261)
- régression sur la gestion des variables globales (passage string → boolean)

## [0.1.0] - 2025-05-22

### Added

- API: suppression de la route /challengeTypes

- Intégration des spécifications OpenAPI dans le code source
  - formatage JSDoc
  - construction de l'interface api-doc par swagger-jsdoc et swagger-ui-express

- Construction d'un générateur de captchas sur la France "hexagonale"
  - route PATCH /admin/kingpin permet de générer N captchas

- Réorganisation de l'arbre d'appel Swagger
  - routes publiques sont placées en premières (/challenge et /health)

- UI: Fix focus avec le polyfill dialog (#38)

- API : modification de toutes les réponses pour fournir un JSON pour les codes HTTP 400 et 500 avec un champ msg

- DEV : Refonte du Docker compose, en mode out-of-the-box, adaptation de la gestion des variables d'environnements en conséquence.

- DOC: refonte de la documentation pour une meilleure lisibilité (#172), ajout de la licence

- API : sprite des captchas en webp

### Changed

- refonte de l'accès MongoDB avec chargement dynamique (#242)
- l'apiKey est stockée hachée et n'est plus affichée après la création du cuser
- revue des variables d'environnement, contraintes d'unicité sur les modèles Mongo et nouveau workflow de jeu de test via docker compose (#253)

### Fixed

- échec de création d'un cuser avec une erreur jose (#222)
- `session_id` forcé en chaîne de caractères
- décalage entre les images front et back dans le sprite généré

## [0.0.3] - 2025-02-24

### Added

- UI: Les préférences d’animations de l’utilisateur sont respectées (#35)
- UI (a11y): Respect du pattern ARIA pour dialog (le focus reste bloqué dans le dialog)
- Ajout de l'état inactif sur les captchas pour préparer leur suppression
  - modèle kingpin a un champ inactive qui peut être mis à true pour empêcher son utilisation
  - route est proposée pour rendre un kingpin inactif (/admin/kingpin/id/deactivate)
  - le tirage au sort des kingpins ne propose que des kingpins actifs
  - la route reset des kingpins tient compte de l'état du kingpin

- Documentation sur l'usage des sessions (/doc/data) :
  - workflow des 4 appels API /challenge...
  - présentation des différents états pris par un document dans la collection session

- Ajout de log de stats pour les captcha de type Quizz

- le referer est normalisé pour tenir compte des différents contextes
  - les tests tiennent compte de cette modification

### Fixed

- UI: Le bouton de vérification est inactif quand il n'y a pas de captcha

- Correction d'un bug : certaines routes ne tenaient pas compte du referer ou de l'IP source utilisée pendant un challenge

## [0.0.2] - 2024-10-04

### Added

- UI: Ajoute un champ honeypot (#100)

### Changed

- UI: Bascule entre mode visuel/accessible via un lien (#102)
- UI: Harmonisation des couleurs (boutons, liens, icones)

## [0.0.1] - 2024-09-20

### Added

- API: logs des statistiques sur la réussite des captchas "kingpin" avec le loglevel 'info'
- UI: Gestion des retour erreur pour l’utilisateur (#67)

### Changed

- UI: Permet de faire la rotation sur la pastille, et pas seulement la poignée (#68)
- UI: Validation du captcha accessible par la touche Entrée (#90)

### Fixed

- UI: Fixe la position du sprite (#89)

[Unreleased]: https://github.com/IGNF/GeoCaptchaAPI/compare/v0.4.5...HEAD
[0.4.5]: https://github.com/IGNF/GeoCaptchaAPI/compare/v0.4.4...v0.4.5
[0.4.4]: https://github.com/IGNF/GeoCaptchaAPI/compare/v0.4.3...v0.4.4
[0.4.3]: https://github.com/IGNF/GeoCaptchaAPI/compare/v0.4.2...v0.4.3
[0.4.2]: https://github.com/IGNF/GeoCaptchaAPI/compare/v0.4.1...v0.4.2
[0.4.1]: https://github.com/IGNF/GeoCaptchaAPI/compare/0.4.0...v0.4.1
[0.4.0]: https://github.com/IGNF/GeoCaptchaAPI/compare/v0.3.1...0.4.0
[0.3.2]: https://github.com/IGNF/GeoCaptchaAPI/compare/v0.3.1...v0.3.2
[0.3.1]: https://github.com/IGNF/GeoCaptchaAPI/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/IGNF/GeoCaptchaAPI/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/IGNF/GeoCaptchaAPI/compare/v0.1.2...v0.2.0
[0.1.2]: https://github.com/IGNF/GeoCaptchaAPI/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/IGNF/GeoCaptchaAPI/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/IGNF/GeoCaptchaAPI/releases/tag/v0.1.0
