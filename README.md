# Geocaptcha

Captcha geographic data based


## installation de l'application :

dans le répertoire racine du Projet git :

$ npm ci --omit-dev

créer .env (à créer à partir de env.default) :
```
# MINIO :
MINIO_ROOT_USER=ladmin_minio # nécessaire uniquement pour le développement
MINIO_ROOT_PASSWORD=xxxxx # nécessaire uniquement pour le développement
MINIO_TILES_ENDPOINT=127.0.0.1
MINIO_TILES_PORT=9000
MINIO_TILES_USESSL=false
MINIO_TILES_USER=ladmin_minio
MINIO_TILES_PASSWORD=xxxxx
MINIO_TILES_BUCKET=tiles
# MONGODB :
MONGO_INITDB_ROOT_USERNAME=ladmin_mdb # nécessaire uniquement pour le développement
MONGO_INITDB_ROOT_PASSWORD=xxxxx # nécessaire uniquement pour le développement
MDB_DATABASE_SERVER=127.0.0.1
MDB_DATABASE_PORT=27017
MDB_DATABASE_NAME=challenges
MDB_DATABASE_USER=ladmin_mdb
MDB_DATABASE_PASSWORD=xxxxx
MDB_AUTH_SOURCE=admin
# Application :
LOG_LEVEL=debug # nécessaire uniquement pour le développement
API_PORT=3000
TOKEN_LIFETIME=1h
JWT_SECRET_KEY=xxxxx
```

variable | description | default | prod ou dev
----- | ----- | ----- | ----- 
MINIO_ROOT_USER | admin MinIO | ladmin_minio | dev
MINIO_ROOT_PASSWORD | admin password | N/A | dev
MINIO_TILES_ENDPOINT | S3 Endpoint | 127.0.0.1 | prod
MINIO_TILES_PORT | S3 TCP Port | 9000 | port
MINIO_TILES_USESSL | TLS | false | prod
MINIO_TILES_USER | user name S3 | ladmin_minio | prod
MINIO_TILES_PASSWORD | user password S3 | N/A | prod
MINIO_TILES_BUCKET | tiles bucket | tiles | prod 
MONGO_INITDB_ROOT_USERNAME | admin MongoDB | ladmin_mdb | dev
MONGO_INITDB_ROOT_PASSWORD | admin password | N/A | dev
MDB_DATABASE_SERVER | MongoDB server hostname | 127.0.0.1 | prod
MDB_DATABASE_PORT | MongoDB serveur TCP Port | 27017 | prod 
MDB_DATABASE_NAME | MongoDB Challenges Database | challenges | prod
MDB_DATABASE_USER | MongoDB user name | ladmin_mdb | prod
MDB_AUTH_SOURCE | MongoDB database auth | admin | prod
MDB_DATABASE_PASSWORD | MongoDB user password | N/A | prod
LOG_LEVEL | niveau des Logs : error, verbose, debug | debug for dev<br>error for prod | prod
API_PORT | API TCP port | 3000 | prod
TOKEN_LIFETIME | lifetime captcha | 1h for debug<br>5mn for prod | prod
JWT_SECRET_KEY | secret key for encrypt challenge tokens with A256CBC-HS512 algorithm | N/A | prod


## pour générer un secret de 512 bits (JWT_SECRET_KEY): 

$ node dev/utils/prep_secrets.js


## Pour contribuer à l'application :

soutien à la construction de l'env. de développement : dev/DEV.md
