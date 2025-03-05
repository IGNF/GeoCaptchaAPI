# GeoCaptcha

Ce document présente la configuration minimal pour deployer le captcha.

## Configuration

Les variables d'environnements sont utilisées par les différents conteneurs de la Stack complète, nous ne décrivons ici que ceux utilisés par les conteneur `api` et `data-injection`.
Celle indiqué par **Définition obligatoire** doivent être disponible, les autres sont facultatives et prendront la valeur par défaut.

Le fichier `env.default` à renommer `.env` contient toutes les variables d'environnement utilisables.

variable               | description                                                              | default
-----------------------|--------------------------------------------------------------------------|------------------------------
S3_ENDPOINT            | Point d'accès au service S3                                              | **définition obligatoire**
S3_PORT                | Port d'accès au service S3                                               | 443
S3_USESSL              | Utilisation de SSL                                                       | true
S3_TILES_KEY_ID        | AccessKey S3                                                             | **définition obligatoire**
S3_TILES_KEY_SECRET    | SecretKey S3                                                             | **définition obligatoire**
S3_REGION              | Region S3 ('us-east-1' pour minio )                                      | us-east-1
S3_TILES_BUCKET        | Nom du bucket                                                            | geocaptcha
MDB_DATABASE_SERVER    | Point d'accès MongoDB                                                    | 127.0.0.1
MDB_DATABASE_PORT      | Port d'accès MongoDB                                                     | 27017
MDB_DATABASE_NAME      | Nom de la base des challenges                                            | challenges
MDB_DATABASE_USER      | Utilisateur MongoDB                                                      | geocaptcha
MDB_DATABASE_PASSWORD  | Mat de passe MongoDB                                                     | **définition obligatoire**
MDB_CLUSTER_CONNECTION | utilisation du protocole **Mongo+srv://** , sinon **mongodb://**         | false
LOG_LEVEL              | niveau des Logs : error, info, verbose, debug                            | info
API_ENDPOINT           | URL d'accès à l'API                                                      | http://127.0.0.1:3000
API_STATIC_ENDPOINT    | URL d'accès aux ressources statiques en mode de dev frontend (sans API)  | http://127.0.0.1:3000/api/v1/
API_PORT               | Port d'accès à l'API                                                     | 3000
API_BASE_URL           | Chemin de l'API                                                          | /api/v1
API_USE_SSL            | Utilisation de SSL                                                       | false
TOKEN_LIFETIME         | Durée de vie d'un challenge                                              | 1h
JWT_SECRET_KEY         | Clé secrète pour le chiffrement des challenges (A256CBC-HS512 algorithm) | **définition obligatoire**
NODE_ENV               | Mode d'exécution node.js                                                 | production
HONEY_POT              | Nom du champs de honeypot                                                | h
REVERSE_PROXY          | Utilisation d'un reverse-proxy en amont, ignoré si vide.                 | ''
HTTPS_PROXY            | Utilisation d'un proxy sortant pour les appels à la GPF, ignoré si vide  | ''

Variables d'environnement spécifiques à la génération du jeu test :

variable                | description                                                                       | default
------------------------|-----------------------------------------------------------------------------------|-----------------------------
INITIAL_DATA            | Activation de la génération du jeu test (Attention : supprime et remplace)        | false
POPULATES_PROXY         | Utilisation d'un proxy sortant pour les appels à l'API Geocaptcha, ignoré si vide | ''
POPULATES_CUSERS_PATH   | Chemin d'accès au fichier de définition des utilisateurs du jeu test              | /home/node/app/cusers.json
POPULATES_KINGPINS_PATH | Chemin d'accès au fichier définitioan des challenges Kingpin                      | /home/node/app/kingpins.json



## Installation

$ npm ci --omit-dev


## 512 bits secret generation for JWT_SECRET_KEY: 

$ node dev/utils/prep_secrets.js


## for developpers :

development environnement installation on local computer (Linx / Debian)

[dev environment](/doc/developpeur/installation.md)
