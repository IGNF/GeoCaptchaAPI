# Change Log

Tous les changement notables seront documentés dans ce fichier.

Le format est basé sur [Keep a Changelog](http://keepachangelog.com/)
et le versionnement se base sur [Semantic Versioning](http://semver.org/).

## Unreleased

### Added

- Ajout de documentation
- Ajout de scripts d'initialisation (seed) pour MongoDB et S3

## [0.5] - 2026-XX

### Changed

### Added

- Mode DSFR (fix #334)

### Fixed

## [0.4.5] - 2026-10-23

- Mise à jour Node.js (CVE-2026-111497)
- Mise à jour de sécurité des packages

## [0.4.4] - 2026-10-13

- mise à jour documentation
- fix bug #427 # 429 #433
- Ajout fonctionalité de "Referer" optionel et ajout appId dans la session

## [0.4.3] - 2026-09-25

### Fixed

- autorisation de `localhost` comme FQDN

## [0.4.2] - 2026-08-07

### Fixed

- correction du calcul de `realIp` sur l'ensemble du projet

## [0.4.1] - 2026-07-10

### Changed

- ajout du mode DSFR
- amélioration de la configuration PurgeCSS pour le thème sombre

### Fixed

- suppression du contour au focus dans le thème sombre

## [0.4] - 2026-06


### Changed

- les images du challenge ne sont plus dessinées dans un canvas, mais utilisées en Blob URL (fix #342)
- autorisation de localhost comme fqdn

### Added

- ajout d'un callback `cancel` sur la fermeture du GéoCaptcha (#381)

- ajout du mode fallback pour distribuer des challenges pré-conçus en cas de perte de connexion BDD/S3
  
### Fixed

- correction du calcul de cursor dans la pagination des routes admin pour cuser, session et kingpin
- meilleure détection du webp (fix #362)

## [0.3.2] - 2026-06-30

### Fixed

- amélioration de la gestion des erreurs sur l'API

## [0.3] - 2026-02

### Changed

- abandon de swagger-jsdoc et swagger-ui-express qui semblent abandonnés
- création de la documentation /api-doc avec swagger-ui-dist et une fonction build dédiée (npm build api-doc)
- remplace de Minio community edition par Garage HQ suite à l'arrêt de l'éditeur : https://cto-externe.fr/actualites-infrastructure/minio-migration-garage/
- Mise à niveau du code source avec la documentation OpenAPI
- Suppression de la déclaration du PORT dans l'image Docker
- Documentation mise à jour suite aux derniers changements (CONTAINER_MODE et compose-local.yaml)
- correction d'un bug qui faisait réussir un challenge sans proposer les bons paramètres (#379)
- enrichissement des tests fonctionnels

### Added

- fonction de pagination sur les routes admin / cuser, session et kingpin. La pagination est basée sur le champ updatedAt présent sur toutes les collections MongoDB
- Une variable d'environnement **CONTAINER_MODE** permet de définir les routes à activer lors du démarrage de l'application ('admin','api','doc','both'). par défaut, toutes les routes sont actives.
  
### Fixed

- correction de la sauvegarde du nouveau hash de APIKEY sur la route /renew
- correction bug sur Header Ubika : X-Original-Forwarded-For


## [0.2] - 2025-08-

### Breaking change

- La création d'un cuser nécéssite une liste de referer (tableau), même si il n'y en a qu'un seul
- Les variables d'environnements API_STATIC_ENDPOINT et API_URL ne sont plus utilisées

### Added

- lib: gestion des erreurs images + incite user à utiliser a11y (fix #236)
- lib: création de 2 fichiers lib différents (avec et sans polyfill) (fix #275)
- mise en place du framework pino pour les LOG
  - passage au JSON pour tous les logs
  - Offuscation des secrets dans les LOG (mode redacted de pino)

- remise en place des tests fonctionnels
  - utilisation de Mocha / Sinon en attendant l'intégration de Cucumber
  - routes Health et Challenge (Kingpin et Quiz)

- revue de la documentation d'installation via docker compose
  - reprise de env.default avec les variables nécessaires
  - typos dans la documentation

- construction de scénario de test de charge
  - construction d'une configuration Gatling (cf. [documentation Gatling](./doc/gatling.md))
  - utilisation du SDK Javascript pour s'intégrer au projet GeocaptchaAPI

### Changed

- lib: utilisation d'une classe .visually-hidden
- lib: remplacement des aria-live=assertive par role=status|alert (fix #210)
- modification cusers :
  - le champ referer est maintenant de type Array pour autoriser le même cuser à gérer plusieurs applications différentes, exemple : referer = ["https://app.net/", "https://app.com", "app.net:8000"]
  - le(s) referer(s) sont nettoyés avant d'être enregistrés dans Mongo via la fonction cleanReferer
- intégration de la réponse utilisateur dans la session
- uniformisation et simplification de la gestion du API_ENDPOINT
- compose file : passage sur une image minio officielle en lieu et place de l'image Bitnami suite au changement de politique de Bitnami, impliquant des modifications mineures dans le compose et les entrypoints.

### Fixed

- lib: empêche la fermeture du dialog pendant un attempt (fix #300)
- lib: éxécute la fonction de callback (onSubmit) en async pour gérer les erreurs (fix #276)
- correction bugs :
  - champ available a maintenant la valeur qui passe à false dès qu'une tentative (attempt) a été réalisée

- problèmes de configuration ESLint
  - reprise avec les plugins Prettier et Mocha et application de la configuration recommandée par ESLint
  - retour de la limite des lignes à 120 caractères

## [0.1] - 2025-03-17

### Added

- API: suppression de la route /challengeTypes

- Intégration des spécifications OpenAPI dans le code source
  - formatage JSDoc
  - construction de l'interface api-doc par swagger-jsdoc et swagger-ui-express

- Construction d'un générateur de captchas sur la France "hexagonale"
  - route PATCH /admin/kingpin permet de généer N captchas

- Réorganisation de l'arbre d'appel Swagger
  - routes publiques sont placées en premières (/challenge et /health)

- UI: Fix focus avec le polyfill dialog (#38)

- API : modification de toutes les réponses pour fournir un JSON pour les codes HTTP 400 et 500 avec un champ msg

- DEV : Refont du Docker compose, en mode out-of-the-box, adaptation de la gestion des variables d'environnements en conséquence.

- DOC: refonte de la documentation pour une meilleure lisibilité

### Changed

### Fixed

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

- Correction d'un bogue : certaines routes ne tenaient pas compte du referer ou de l'IP source utilisée pendant un challenge

- Ajout de log de stats pour les captcha de type Quizz

- le referer est normalisé pour tenir compte des différents contextes
  - les tests tiennent compte de cette modification

### Changed

### Fixed

- UI: Le bouton de vérification est inactif quand il n'y a pas de captcha

- UI: Le bouton de vérification est inactif quand il n'y a pas de captcha

- Correction d'un bug : certaines routes ne tenaient pas compte du referer ou de l'IP source utilisée pendant un challenge



## [0.0.2] - 2024-10-04

### Added

- UI: Ajoute un champ honeypot (#100)

### Changed

- UI: Bascule entre mode visuel/accessible via un lien (#102)
- UI: Harmonisation des couleurs (boutons, liens, icones)

### Fixed


## [0.0.1] - 2024-09-20

### Added

- API: logs des statistiques sur la réussite des captchas "kingpin" avec le loglevel 'info'
- UI: Gestion des retour erreur pour l’utilisateur (#67)

### Changed

- UI: Permet de faire la rotation sur la pastille, et pas seulement la poignée (#68)
- UI: Validation du captcha accessible par la touche Entrée (#90)

### Fixed

- UI: Fixe la position du sprite (#89)
