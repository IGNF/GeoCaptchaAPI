# Démarrer la stack GeoCaptchaAPI

Ce document décrit les différentes méthodes pour lancer la stack GeoCaptchaAPI selon le contexte d'utilisation.

  🟢 méthode éprouvée / recommandée
  🟠 méthode à tester / experimentale

## Vue d'ensemble des composants

| Composant | Rôle | Obligatoire |
|-----------|------|-------------|
| **API Node.js** | Cœur de l'application | Oui |
| **MongoDB** | Sessions, cusers, données de challenge | Oui (sauf mode fallback) |
| **S3** (Garage / MinIO / AWS) | Stockage des images de captcha | Oui (sauf mode fallback) |

> 💡Pour tester : [health](http://localhost:3000/api/v1/health) / [swagger](http://localhost:3000/api/v1/api-doc)

---

## 🟢 Méthode 1 — Docker Compose (recommandée)

Lance toute la stack en une commande depuis le dossier `developpement/`.

> Prérequis : [Docker](https://docs.docker.com/get-docker/) avec le plugin Compose v2.

> 💡Plus d'info : [Deploy-Docker](./deploy-docker.md)

### Premier démarrage (avec injection des données)

```bash
cd developpement/
INITIAL_DATA=true docker compose up -d
```

Cette commande :
1. Démarre MongoDB et initialise l'utilisateur applicatif
2. Démarre Garage (S3 compatible)
3. Démarre l'API
4. Lance le conteneur `data-injection` qui crée le compte admin et injecte les cusers et kingpins

Suivre la progression de l'injection :
```bash
docker compose logs -f data-injection
```

Récupérer les credentials du compte de test créé :
```bash
docker compose cp data-injection:/tmp/credentials.json .
```

### Démarrages suivants

```bash
cd developpement/
docker compose up -d
```

### Arrêter la stack

```bash
docker compose down
```

### Variables d'environnement

Créer un fichier `.env` dans `developpement/` pour surcharger la configuration par défaut (proxy d'entreprise, ports, mots de passe…). 

>💡Voir [configuration.md](configuration.md) pour la liste complète.

---

## 🟢 Méthode 2 — API locale, backends Docker

Backends (MongoDB + S3) dans Docker, API lancée directement sur la machine. Utile pour le développement actif de l'API.

### 1. Démarrer les backends

```bash
cd developpement/
docker compose up -d mongo garage
```

### 2. Configurer l'environnement

```bash
cp env.default .env
# Éditer .env : MDB_DATABASE_PASSWORD, JWT_SECRET_KEY, S3_TILES_KEY_SECRET au minimum
```

>💡Voir [configuration.md](configuration.md) pour la liste complète

### 3. Créer le compte admin (une seule fois)

```bash
cp src/jobs/initiate.env .env   # ou compléter le .env existant
node src/jobs/initiate.js
```

Variables requises : `MDB_DATABASE_PASSWORD`, `ADMIN_API_ID`, `ADMIN_API_KEY` (base64), `ADMIN_API_MAIL`.

### 4. Injecter les données

```bash
# MongoDB : cusers, kingpins, quizzes, sessions
npm run seed-mdb

# S3 : images de captcha
npm run seed-s3
```

### 5. Lancer le swagger

```bash
npm run api-doc
```

### 6. Lancer l'API

```bash
npm run api-start
# ou en mode watch avec logs formatés :
npm run api-dev
```

---

## 🟠 Méthode 3 — Entièrement local (sans Docker)

Tous les composants tournent directement sur la machine.

### Prérequis

- **Node.js** ≥ 20
- **MongoDB** — installation native ou [MongoDB Atlas](https://www.mongodb.com/atlas) (cloud gratuit)
  - Linux : `apt install mongodb` ou [téléchargement officiel](https://www.mongodb.com/try/download/community)
  - macOS : `brew install mongodb-community`
- **MinIO** — binaire unique, [min.io/download](https://min.io/download)

### Démarrer MongoDB

```bash
# Démarrage du service (Linux systemd)
sudo systemctl start mongod

# Créer l'utilisateur applicatif (une seule fois)
mongosh --eval "
  db = db.getSiblingDB('challenges');
  db.createUser({ user: 'geocaptcha', pwd: 'pAssw0rd', roles: [{ role: 'readWrite', db: 'challenges' }] });
"
```

### Démarrer MinIO

```bash
# Démarrer le serveur MinIO
MINIO_ROOT_USER=root MINIO_ROOT_PASSWORD=pAssw0rd minio server ./data --console-address :9001 &

# Créer le bucket et l'utilisateur applicatif (avec le client mc)
mc alias set local http://127.0.0.1:9000 root pAssw0rd
mc mb local/geocaptcha
mc admin user add local geocaptcha pAssw0rd
mc admin policy attach local readwrite --user geocaptcha
```

- 💡Utilisation de mc (MinIO Client CLI, compatible Garage)

```bash
# Installer mc
wget https://dl.min.io/client/mc/release/linux-amd64/mc && chmod +x mc

# Configurer l'alias (adapter les credentials depuis developpement/compose.yaml)
mc alias set geocaptcha http://127.0.0.1:3900 GK3515373e4c851ebaad366558 7d37d093435a41f2aab8f13c19ba067d9776c90215f56614adad6ece597dbb34

# Lister les buckets
mc ls geocaptcha

# Lister les images dans le bucket
mc ls geocaptcha/geocaptcha

# Télécharger une image
mc cp geocaptcha/geocaptcha/570-02000-backend.png /tmp/
```

### Suite identique à la méthode 2 (étapes 2 à 6)

```bash
cp env.default .env            # adapter MDB_DATABASE_PASSWORD, S3_TILES_KEY_SECRET, JWT_SECRET_KEY
node src/jobs/initiate.js      # compte admin
npm run seed-mdb               # données MongoDB
npm run seed-s3                # images S3
npm run api-doc                # swagger
npm run api-start              # API
```

---

## 🟢 Méthode 4 — Mode dégradé (sans backends)

Lance l'API sans MongoDB ni S3. Les challenges sont servis depuis des fichiers locaux. Suffisant pour développer le front-end ou tester les routes publiques.

```bash
FALLBACKMODE=true \
FALLBACKMODE_CONFIG_PATH=developpement/docker/data/fallbackModeConfig.json \
FALLBACKMODE_IMAGE_PATH=developpement/docker/data/images/ \
JWT_SECRET_KEY=uneCleDe64CaracteresMinimumPourLeChiffrementDesTokensJWT0000000000 \
MDB_DATABASE_PASSWORD=inutilise \
S3_TILES_KEY_SECRET=inutilise \
npm run api-start
```

> En mode dégradé, toutes les routes d'administration sont désactivées (retour `503`).

---

## Récapitulatif

| | Docker complet | API locale + backends Docker | Entièrement local | Mode dégradé |
| --- | :---: | :---: | :---: | :---: |
| Complexité | Faible | Moyenne | Élevée | Très faible |
| MongoDB | Docker | Docker | Natif | ✗ |
| S3 | Docker (Garage) | Docker (Garage) | MinIO natif | ✗ |
| Routes admin | ✓ | ✓ | ✓ | ✗ |
| Usage typique | Démonstration / CI | Développement API | Environnement contraint | Développement front |

---

## Scripts disponibles

```bash
npm run api-doc        # construire swagger
npm run api-start      # Démarrer l'API
npm run api-dev        # Démarrer l'API en mode watch (nodemon + pino-pretty)
npm run seed-mdb       # Injecter les données MongoDB (cusers, kingpins, quizzes, sessions)
npm run seed-s3        # Uploader les images dans le bucket S3
```

Scripts de job (exécutés avec `node`) :

```bash
node src/jobs/initiate.js   # Créer le compte admin (accès direct MongoDB)
node src/jobs/reset-data.js # Supprimer toutes les données via l'API REST
```
