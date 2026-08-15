# Variables d'environnements

Les variables d'environnements sont utilisées par les différents conteneurs de la Stack complète, nous ne décrivons ici que ceux utilisés par les conteneur `api` et `data-injection`.
Celle indiqué par **Définition obligatoire** doivent être disponible, les autres sont facultatives et prendront la valeur par défaut.

Le fichier `env.default` à renommer `.env` contient toutes les variables d'environnement utilisables.

variable               | description                                                              | default
-----------------------|--------------------------------------------------------------------------|------------------------------
S3_ENDPOINT            | Point d'accès au service S3                                              | 127.0.0.1
S3_PORT                | Port d'accès au service S3                                               | 443
S3_USESSL              | Utilisation de SSL                                                       | true
S3_TILES_KEY_ID        | AccessKey S3                                                             | geocaptcha
S3_TILES_KEY_SECRET    | SecretKey S3                                                             | **définition obligatoire**
S3_REGION              | Region S3 ('us-east-1' pour minio )                                      | us-east-1
S3_TILES_BUCKET        | Nom du bucket                                                            | geocaptcha
MDB_DATABASE_SERVER    | Point d'accès MongoDB                                                    | 127.0.0.1
MDB_DATABASE_PORT      | Port d'accès MongoDB                                                     | 27017
MDB_DATABASE_NAME      | Nom de la base des challenges                                            | challenges
MDB_DATABASE_USER      | Utilisateur MongoDB                                                      | geocaptcha
MDB_DATABASE_PASSWORD  | Mot de passe MongoDB                                                     | **définition obligatoire**
MDB_CLUSTER_CONNECTION | utilisation du protocole **Mongo+srv://** , sinon **mongodb://**         | false
LOG_LEVEL              | niveau des Logs : silent, error, warn, info, debug                       | info
CONTAINER_MODE         | Mode de démarrage des conteneurs : api,admin,doc,both                    | both
API_ENDPOINT           | URL d'accès externe à l'API                                              | http://127.0.0.1:3000/api/v1
NODE_PORT              | Port d'accès à l'API                                                     | 3000
TOKEN_LIFETIME         | Durée de vie d'un challenge                                              | 1h
JWT_SECRET_KEY         | Clé secrète pour le chiffrement des challenges (A256CBC-HS512 algorithm) | **définition obligatoire**
NODE_ENV               | Mode d'exécution node.js                                                 | production
HONEY_POT              | Nom du champs de honeypot                                                | h
HTTPS_PROXY            | Utilisation d'un proxy sortant pour les appels à la GPF, ignoré si vide  | ''
CYPRESS_SHADOW_DOM     | Utilise un shadowDOM ouvert ou fermé pour tests Cypress                  | false

Variables d'environnement spécifiques à la génération du jeu test :

variable            | description                                                             | default
--------------------|-------------------------------------------------------------------------|-----------------------------
INITIAL_DATA        | Activation de la génération du jeu test                                 | false
ADMIN_API_ID        | Identifiant de l'administrateur de l'API **Geocaptcha**                 | **définition obligatoire**
ADMIN_API_KEY       | Clé de l'administrateur de la'API **Geocaptcha** (base64)               | **définition obligatoire**
ADMIN_API_MAIL      | email de l'administrateur de l'API **Geocaptcha**                       | **définition obligatoire**
CUSERS_PATH         | Chemin d'accès au fichier définition des cusers du jeu test             | /home/node/app/cusers.json
KINGPINS_PATH       | Chemin d'accès au fichier définition des challenges Kingpin du jeu test | /home/node/app/kingpins.json
SEED_DATA_PATH      | Chemin d'accès au fichier définition du jeu test                        | /home/node/app/seed.json
SEED_S3_IMAGES_PATH | Chemin d'accès aux images                                               | /home/node/app/images/

Variables d'environnement spécifiques au mode dégradé :

variable                 | description                                  | default
-------------------------|----------------------------------------------|------------------
FALLBACKMODE             | Activation du mode                           | false
FALLBACKMODE_CONFIG_PATH | Chemin d'accès au fichier définition         | /home/node/app/fallbackModeConfig.json
FALLBACKMODE_IMAGE_PATH  | Chemin d'accès aux images                    | /home/node/app/images/

Exemple de fichier `.env` utilisé dans developpement :

```ini
API_ENDPOINT=http://127.0.0.1:3000/api/v1
NODE_PORT=3000
# S3
S3_ENDPOINT=garage
S3_PORT=3900
S3_USESSL=false
S3_TILES_KEY_ID=GK3515373e4c851ebaad366558
S3_TILES_KEY_SECRET=7d37d093435a41f2aab8f13c19ba067d9776c90215f56614adad6ece597dbb34
S3_REGION=garage
S3_TILES_BUCKET=geocaptcha
# Mongo
MDB_DATABASE_SERVER=mongo
MDB_DATABASE_PORT=27017
MDB_DATABASE_NAME=geocaptcha
MDB_DATABASE_USER=geocaptcha
MDB_DATABASE_PASSWORD=pAssw0rd
MDB_CLUSTER_CONNECTION=false
# Divers
LOG_LEVEL=debug
CONTAINER_MODE=both
TOKEN_LIFETIME=1h
JWT_SECRET_KEY=CLEALPHANUMERIQUEENTRE64ET256CARACTERESCLEALPHANUMERIQUEENTRE64ET256CARACTERES
NODE_ENV=production
HONEY_POT=h
HTTPS_PROXY=''
CYPRESS_SHADOW_DOM=false
# Admin
INITIAL_DATA=false
ADMIN_API_ID=admin
ADMIN_API_KEY='YW16ZWFsdXZhenVvdmhhbXZoYW11dmhhZXBydXZoYWVwdmhhb211aAo='
ADMIN_API_MAIL=admin@geocaptcha.local
# Data
CUSERS_PATH=./developpement/docker/data/cusers.json
KINGPINS_PATH=./developpement/docker/data/kingpins.json
SEED_DATA_PATH=./developpement/docker/data/seed.json
SEED_CLEAR=false
SEED_S3_IMAGES_PATH=./developpement/docker/data/images
# Fallback
FALLBACKMODE=false
FALLBACKMODE_CONFIG_PATH=./developpement/docker/data/fallbackModeConfig.json
FALLBACKMODE_IMAGE_PATH=./developpement/docker/data/images/
```
