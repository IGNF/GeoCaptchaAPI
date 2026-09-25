# Dépendances

GeoCaptchaAPI s'appuie sur plusieurs bibliothèques externes. La liste exacte des versions est définie dans [package.json](package.json) et verrouillée dans [package-lock.json](package-lock.json).

## Dépendances d'exécution

- `@gouvfr/dsfr` : composants d'interface du Système de Design de l'État français
- `bcrypt` : hachage des secrets
- `compression` : compression HTTP
- `cors` : gestion des règles CORS
- `debug` : journalisation conditionnelle
- `dotenv` : chargement des variables d'environnement
- `express` : serveur HTTP principal
- `express-validator` : validation des requêtes
- `http-errors` : génération d'erreurs HTTP
- `https-proxy-agent` : proxy HTTP(S)
- `jose` : manipulation des jetons chiffrés
- `minio` : accès au stockage objet compatible S3
- `mongoose` : accès MongoDB
- `multer` : gestion des envois de fichiers
- `node-fetch` : requêtes HTTP côté serveur
- `pino` et `pino-http` : journalisation
- `proj4` : reprojections géographiques
- `sharp` : traitement d'images
- `validator` : fonctions de validation complémentaires

## Dépendances de développement et de test

- `@eslint/js`, `eslint`, `eslint-plugin-mocha`, `eslint-plugin-prettier`, `prettier` : contrôle du style JavaScript
- `stylelint`, `stylelint-config-standard`, `stylelint-prettier` : contrôle du style CSS
- `mocha`, `chai`, `sinon`, `supertest`, `c8` : tests automatisés et couverture
- `cypress`, `cypress-real-events`, `start-server-and-test` : tests fonctionnels navigateur
- `esbuild`, `htmlnano`, `svgo`, `purgecss` : génération et optimisation des assets
- `http-server`, `nodemon`, `pino-pretty` : outils locaux de développement
- `swagger-ui-dist`, `yaml`, `@seriousme/openapi-schema-validator` : documentation et validation OpenAPI
- `@gatling.io/*` : scénarios de charge

## Remarques

- Les dépendances transitives et leurs licences sont gérées par le gestionnaire npm et documentées indirectement via les fichiers de verrouillage.
- Lors d'une mise à jour de dépendance, vérifiez l'impact sur le lint, les tests et la génération de la documentation.