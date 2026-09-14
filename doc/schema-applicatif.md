# Schema applicatif GeoCaptchaAPI

Ce document decrit la vue applicative globale : clients, API, base de donnees, stockage objet et dependances externes.

## Vue d'ensemble

```mermaid
flowchart LR
    U[Utilisateur]
    B[Navigateur client]
    W[Widget GeoCaptcha JS\nlib.js / captcha.js]

    subgraph API[GeoCaptchaAPI - Node.js / Express]
        M[Middleware auth + controles\nroute publique/privee/admin]
        R[Routes /api/v1/challenge\n/health /admin]
        C[Challenge Engine\nkingpin / quiz]
        T[Service Token JWT/JWE]
        SVC[Service Sessions]
    end

    subgraph DB[MongoDB]
        SESS[(Collection sessions)]
        CUSERS[(Collection cusers)]
        CAP[(Collections challenges\nkingpin / quiz)]
    end

    subgraph OBJ[S3 Object Storage]
        BUCKET[(Bucket tuiles/images captcha)]
    end

    EXT[GeoPF WMTS\nsource cartographique]
    ADM[Client Admin]
    APP[Serveur applicatif client]

    U --> B --> W
    W -->|creation challenge\n+ attempt| R
    R --> M
    M --> C
    C --> SVC
    C --> T
    SVC --> SESS
    M --> CUSERS
    C --> CAP
    C --> BUCKET
    C --> EXT

    ADM -->|routes admin + cles API| R
    APP -->|validation token| R
```

## Flux metier resume

1. Le client web demande un challenge a l'API.
2. L'API cree une session et un token de challenge.
3. Le moteur de challenge lit les ressources (S3/GeoPF) et renvoie le captcha au client.
4. Le client envoie sa reponse; la session est mise a jour en base.
5. Le serveur applicatif du client valide le token via l'API avant d'autoriser l'action metier.

## Composants data

- MongoDB
  - sessions : etat du challenge, tentatives, succes, referer, IP, token associe.
  - cusers : applications clientes autorisees (appId, apiKey, role, referer).
  - collections de types de captcha : donnees de challenge selon le type.
- S3
  - Bucket des ressources de captcha (images/tiles).
