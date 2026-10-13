# Base de données MongoDB

Ce document décrit la structure de la base de données MongoDB utilisée par GeoCaptchaAPI, les collections qu'elle contient et leur rôle dans le fonctionnement de l'application.

## Rôle général

MongoDB est le seul système de persistance de l'API (hors stockage objet S3). Elle centralise :

- les **sessions** de captcha en cours ou terminées,
- les **utilisateurs clients** (applications autorisées à utiliser l'API),
- les **données de challenge** pour chaque type de captcha (kingpin, quiz, …).

La base est accédée via [Mongoose](https://mongoosejs.com/). La connexion est initiée au démarrage de l'application et les modèles sont chargés dynamiquement selon les types de captcha disponibles.

## Paramètres de connexion

Les paramètres sont fournis par variables d'environnement (voir [configuration.md](configuration.md)) :

variable               | description                                     | défaut
-----------------------|-------------------------------------------------|----------
`MDB_DATABASE_SERVER`  | Hôte MongoDB                                    | 127.0.0.1
`MDB_DATABASE_PORT`    | Port MongoDB                                    | 27017
`MDB_DATABASE_NAME`    | Nom de la base                                  | challenges
`MDB_DATABASE_USER`    | Utilisateur                                     | geocaptcha
`MDB_DATABASE_PASSWORD`| Mot de passe                                    | obligatoire
`MDB_CLUSTER_CONNECTION`| Utilise `mongodb+srv://` si `true`             | false

Deux modes de connexion sont supportés :

- **Nœud unique** (`MDB_CLUSTER_CONNECTION=false`) : URI `mongodb://<host>:<port>/<db>`
- **Cluster / Atlas** (`MDB_CLUSTER_CONNECTION=true`) : URI `mongodb+srv://<host>/<db>`

>💡Utiliser l'extension VS Code
MongoDB for VS Code pour parcourir les collections directement dans l'éditeur.

## Collections

### `sessions`

Stocke l'état de chaque session de captcha, depuis sa création jusqu'à sa résolution (succès ou échec).

Champ          | Type          | Défaut     | Description
---------------|---------------|------------|---------------------------------------------------
`captcha.type` | String (enum) | —          | Type de captcha : `kingpin` ou `quiz`
`captcha.challenge` | Mixed    | —          | Données du challenge associé (référence au document challenge du type concerné)
`ip`           | String        | —          | Adresse IP du client à l'origine de la session
`success`      | Boolean       | `false`    | `true` si le client a répondu correctement
`attempts`     | Number        | `0`        | Nombre de tentatives effectuées
`available`    | Boolean       | `true`     | `false` une fois la session consommée (succès ou échec)
`begin`        | Date          | `Date.now` | Horodatage de création de la session
`end`          | Date          | `null`     | Horodatage de clôture de la session
`referer`      | String        | —          | URL de l'application cliente ayant initié la session
`appId`        | String        | `null`     | Identifiant de l'application (premier à valider le GeoCaptcha)
`visited`      | Boolean       | `false`    | Indique si la session a été consultée (validation côté serveur applicatif)
`challengeId`  | String        | `''`       | Identifiant du challenge (renseigné en mode fallback)
`response`     | Object        | —          | Réponse soumise par le client
`createdAt`    | Date          | auto       | Horodatage de création (géré par Mongoose `timestamps`)
`updatedAt`    | Date          | auto       | Horodatage de dernière modification (géré par Mongoose `timestamps`)

**Cycle de vie d'une session :**

1. Créée à la demande d'un challenge (`available: true`, `success: false`).
2. Mise à jour à chaque tentative de l'utilisateur (`attempts` incrémenté).
3. Clôturée (`available: false`, `end` renseigné) sur succès ou dépassement de tentatives.
4. Consultée par le serveur applicatif client pour valider le token (`visited: true`).

---

### `cusers`

Stocke les **applications clientes** autorisées à accéder à l'API (Consumer Users). Chaque enregistrement correspond à une application tierce disposant d'une clé d'API.

Champ      | Type   | Contraintes            | Description
-----------|--------|------------------------|---------------------------------------------------
`appId`    | String | unique, index, requis  | Identifiant de l'application cliente (≥ 5 caractères)
`apiKey`   | String | —                      | Clé d'API hashée permettant l'authentification
`role`     | String | requis                 | Rôle de l'application : `private` ou `admin`
`referer`  | Mixed  | —                      | Liste des URL de referer autorisées pour cette application
`email`    | String | unique, index, requis  | Email de contact de l'application cliente
`createdAt`| Date   | auto                   | Horodatage de création (géré par Mongoose `timestamps`)
`updatedAt`| Date   | auto                   | Horodatage de dernière modification (géré par Mongoose `timestamps`)

**Rôles possibles :**

| Rôle      | Accès                                               |
|-----------|-----------------------------------------------------|
| `public`  | Routes publiques uniquement (challenge, health)     |
| `private` | Routes publiques + validation de session            |
| `admin`   | Toutes les routes (gestion cusers, challenges, …)   |

---

### `kingpin`

Stocke les challenges de type **Kingpin** : chaque document représente un point géographique de référence (landmark) utilisé pour générer un captcha cartographique.

Champ            | Type          | Contraintes            | Description
-----------------|---------------|------------------------|---------------------------------------------------
`name`           | String        | unique, index, requis  | Identifiant métier du kingpin
`tileCoord.x`    | Number        | —                      | Colonne de la tuile WMTS
`tileCoord.y`    | Number        | —                      | Ligne de la tuile WMTS
`tileMatrix`     | Number        | —                      | Niveau de zoom (TileMatrix)
`mode.type`      | String (enum) | —                      | Mode d'imagerie : `scan` (scan cadastral) ou `ortho` (photographie aérienne)
`backendId`      | String        | —                      | Identifiant de l'image côté backend (S3)
`frontendId`     | String        | —                      | Identifiant de l'image côté frontend (transmis au client)
`inactive`       | Boolean       | défaut `false`         | `true` pour désactiver le kingpin sans le supprimer
`createdAt`      | Date          | auto                   | Horodatage de création (géré par Mongoose `timestamps`)
`updatedAt`      | Date          | auto                   | Horodatage de dernière modification (géré par Mongoose `timestamps`)

**Fonctionnement :** lors de la génération d'un challenge, l'API tire aléatoirement un kingpin actif (`inactive: false`), récupère l'image associée depuis S3, applique une rotation aléatoire et la soumet au client.

---

### `quiz`

Stocke les challenges de type **Quiz** : chaque document représente une question/réponse numérique.

Champ      | Type   | Contraintes           | Description
-----------|--------|-----------------------|-------------------------------------------
`name`     | String | unique, index         | Identifiant du quiz
`question` | String | —                     | Texte de la question posée à l'utilisateur
`response` | String | —                     | Réponse attendue (valeur numérique)
`createdAt`| Date   | auto                  | Horodatage de création (géré par Mongoose `timestamps`)
`updatedAt`| Date   | auto                  | Horodatage de dernière modification (géré par Mongoose `timestamps`)

**Fonctionnement :** une valeur numérique aléatoire est générée, et une question de type "quel est le nombre juste avant/entre/après X ?" est construite dynamiquement. En mode fallback, les quizzes sont lus depuis le fichier de configuration local.

---

## Extensibilité

La liste des collections de challenges (actuellement `kingpin` et `quiz`) est chargée **dynamiquement** au démarrage depuis le répertoire `src/captchas/types/`. Tout nouveau type de challenge implémentant la classe abstraite `Challenge` et exposant les méthodes `getMongoModel()` et `getMongoOption()` sera automatiquement enregistré comme nouvelle collection MongoDB.

## Initialisation

Le script `developpement/docker/mongo-init/challenges-init.js` est exécuté au premier démarrage du conteneur MongoDB. Il crée l'utilisateur applicatif avec les droits `readWrite` sur la base configurée.

Les données initiales (cusers, kingpins) sont injectées via le conteneur `data-injection` en utilisant le job `src/jobs/initiate.js`, déclenché si la variable d'environnement `INITIAL_DATA=true`.
