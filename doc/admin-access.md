# Accès aux routes d'administration

Toutes les routes sous `/api/v1/admin/*` sont protégées. Elles nécessitent un compte de rôle `admin`.

## Créer le compte admin initial

Le premier compte admin **ne peut pas être créé via l'API** (il faudrait déjà être admin). On utilise le job `src/jobs/initiate.js` qui écrit directement en base MongoDB, sans passer par l'API.

Copier et adapter le fichier d'environnement :

```bash
cp src/jobs/initiate.env .env
```

Variables obligatoires à renseigner :

variable                | description
------------------------|-------------------------------------------------------------
`MDB_DATABASE_PASSWORD` | Mot de passe MongoDB
`ADMIN_API_ID`          | Identifiant du compte admin (ex. `admin`)
`ADMIN_API_KEY`         | Mot de passe du compte admin, **encodé en base64**
`ADMIN_API_MAIL`        | Email de contact du compte admin

> Pour encoder une valeur en base64 : `echo -n "monMotDePasse" | base64`

Puis lancer le job :

```bash
node src/jobs/initiate.js
```

## Accéder aux routes admin

Toutes les requêtes vers `/api/v1/admin/*` doivent comporter deux en-têtes HTTP :

```ini
x-app-id: <appId>
x-api-key: <apiKey en clair>
```

Exemple avec curl :

```bash
curl -X GET \
     -H "x-app-id: admin" \
     -H "x-api-key: monMotDePasse" \
     http://localhost:3000/api/v1/admin/cuser
```

💡 **certificat auto-signé**
> il arrive sur un environnement de test que nous utilisions des certificats TLS non signée (c'est à dire non reconnus par notre système d'exploitation Windows ou Linux), il faut donc utiliser dans ce cas le paramètre `-k` pour que curl accepte de lancer la requête

## Créer d'autres comptes via l'API

Une fois le compte admin opérationnel, les comptes suivants se créent via l'API :

```bash
curl -X POST http://localhost:3000/api/v1/admin/cuser \
  -H "Content-Type: application/json" \
  -H "x-app-id: admin" \
  -H "x-api-key: monMotDePasse" \
  -d '{
    "appId": "monApp",
    "email": "contact@monapp.fr",
    "role": "private",
    "referer": ["https://monapp.fr/"]
  }'
```

La réponse contient l'`apiKey` générée — à conserver, elle n'est pas récupérable ensuite.

💡 En cas de perte de cette clef, il reste possible de regénérer une nouvelle clef via un appel `POST /admin/cuser/{appId}/renew`

## Rôles

| Rôle | En-têtes requis | Accès |
|------|-----------------|-------|
| `public` | aucun | Routes publiques : `/challenge`, `/health` |
| `private` | `x-app-id` + `x-api-key` | + validation de session (`/challenge/{token}/validation`) |
| `admin` | `x-app-id` + `x-api-key` | Tout : `/admin/cuser`, `/admin/session`, `/admin/kingpin`, … |

---

## Référence des routes admin

Toutes les routes sont préfixées par `/api/v1/admin`.

### Paramètres de pagination communs

Les routes de liste (`GET /`) acceptent les paramètres de query suivants :

| Paramètre  | Type    | Défaut | Description |
|------------|---------|--------|-------------|
| `nbObjects`| entier  | 100    | Nombre de résultats (max 10 000) |
| `paginated`| boolean | false  | Active la pagination par curseur |
| `cursor`   | timestamp ms | — | Curseur pour la page suivante (timestamp Unix ms) |
| `order`    | string  | —      | Ordre de tri : `olderFirst` ou `newerFirst` |
| `fields`   | string[] | tous  | Champs à retourner (voir chaque route) |

---

### `/admin/cuser` — Comptes clients (Consumer Users)

| Méthode | Route | Description | Corps / Paramètres |
|---------|-------|-------------|-------------------|
| `GET` | `/admin/cuser` | Liste paginée des cusers | query : paramètres de pagination, `fields` : `appId`, `email`, `referer`, `role`, `createdAt`, `updatedAt` |
| `POST` | `/admin/cuser` | Créer un cuser — génère et retourne une `apiKey` | body : `appId`, `email`, `role` (`private`\|`admin`), `referer` (tableau d'URL) |
| `GET` | `/admin/cuser/:appId` | Lire un cuser (sans `apiKey`) | — |
| `PUT` | `/admin/cuser/:appId` | Modifier un cuser | body : `email`, `referer`, `role` (au moins un) |
| `DELETE` | `/admin/cuser/:appId` | Supprimer un cuser (interdit pour `admin`) | — |

> **Important :** l'`apiKey` retournée par `POST` est la seule occasion de la récupérer en clair. Elle est stockée hashée en base et n'est pas ré-affichable.

---

### `/admin/session` — Sessions de captcha

| Méthode | Route | Description |
|---------|-------|-------------|
| `GET` | `/admin/session` | Liste paginée des sessions — `fields` : `captcha`, `ip`, `success`, `attempts`, `available`, `begin`, `end`, `referer`, `visited`, `challengeId`, `response`, `createdAt`, `updatedAt` |
| `GET` | `/admin/session/:sessionId` | Lire une session par son identifiant MongoDB |
| `DELETE` | `/admin/session/:sessionId` | Supprimer une session |

---

### `/admin/kingpin` — Challenges Kingpin

| Méthode | Route | Description | Corps / Paramètres |
|---------|-------|-------------|-------------------|
| `GET` | `/admin/kingpin` | Liste paginée des kingpins | query : paramètres de pagination, `fields` : `name`, `tileCoord`, `tileMatrix`, `backendId`, `frontendId`, `inactive`, `createdAt`, `updatedAt` |
| `POST` | `/admin/kingpin` | Importer un kingpin | body : `id`, `zipcode`, `x`, `y`, `z`, `mode` (`scan`\|`ortho`), `ok` (`0`=ignoré, `1`=valide) |
| `GET` | `/admin/kingpin/:kingpinId` | Lire un kingpin par son `name` |  — |
| `DELETE` | `/admin/kingpin/:kingpinId` | Supprimer un kingpin | — |
| `POST` | `/admin/kingpin/:kingpinId/deactivate` | Désactiver un kingpin (sans le supprimer) | — |

> Le `name` d'un kingpin est calculé automatiquement à l'import : `{id}-{zipcode}` (ex. `570-02000`).

---

> **Note :** le type de challenge `quiz` ne dispose pas de routes d'administration. Les quizzes sont injectés directement en base via le script `src/jobs/seed.js`.
