# Geocaptcha

Captcha geographic data based


## Pré-requis :

- Node / npm disponibles
- sources GeoCaptcha déposées dans un répertoire (~/sources/captcha retenu pour la suite)


## installation du projet :

$ cd sources/captcha

$ npm init

$ npm install


## Configuration du Projet :

dans le répertoire du Projet, recopier env.default en .env pour stocker les secrets

NB : si vous utilisez un environnement de développement en local (cf. captcha/dev/DEV.md), attention à conserver la cohérence entre les deux fichiers .env (captcha/.env et captcha/dev/images/.env)

Contenu du fichier .env :

| paramètre | valeur par défaut | description |
| ----- | ----- | ----- |
| NODE_PORT | 3000 | Node port | 
| LOG_LEVEL | debug | verbosité : error, warn, info, verbose, debug |
| MDB_DATABASE_SERVER | 127.0.0.1 | MONGO hostname |
| MDB_DATABASE_PORT | 27017 |  MONGO hostname |
| MDB_DATABASE_NAME | challengesDB |  MONGO database name |
| MDB_DATABASE_USER | challenger | MONGO user name |
| MDB_DATABASE_PASSWORD | <TODO> |  MONGO user password |
| MDB_DATABASE_COLLECTION | challenges | MONGO collection |
| MINIO_TILES_ENDPOINT | 127.0.0.1 | MINIO hostname |
| MINIO_TILES_PORT | 9000 | MINIO port |
| MINIO_TILES_USESSL | false | SSL or not |
| MINIO_TILES_USER | letiler | MINIO user password |
| MINIO_TILES_PASSWORD | <TODO> | MINIO user password |
| MINIO_TILES_BUCKET | tiles | bucket des png |
| JWT_SECRET_KEY | <TODO> | secret pour générer les tokens des challenges (SHA 512) |
| TOKEN_LIFETIME | 1d | durée de vie du token de challenges (format type : 1d développement, 5m production...) |



## lancer le projet

```
$ npm  run api-dev
```













 
