# Geocaptcha

Captcha geographic data based


## installation de l'application :

dans le répertoire racine du Projet git :

$ npm ci --omit-dev

créer .env (à créer à partir de env.default) :
```
# S3 :
S3_ENDPOINT=127.0.0.1
S3_PORT=9000
S3_USESSL=false
S3_TILES_USER=luser_s3
S3_TILES_PASSWORD=poaiupohoiyhnquoinuhyciue
S3_TILES_BUCKET=tiles
# MONGODB :
MDB_DATABASE_SERVER=127.0.0.1
MDB_DATABASE_PORT=27017
MDB_DATABASE_NAME=challenges
MDB_DATABASE_USER=luser_mdb
MDB_DATABASE_PASSWORD=clkuhgrzoirhzcgniurhcgrueizcghrueizcgh
# Application :
LOG_LEVEL=debug
API_PORT=3000
TOKEN_LIFETIME=1h
JWT_SECRET_KEY=lcskirgczogirjuoicghrezcgniruezhcgrueihcgruiesdflkijhoihuzoerghqsdfqsdfqsdf
```

variable | description | default | prod ou dev
----- | ----- | ----- | ----- 
S3_ENDPOINT | S3 Endpoint | 127.0.0.1 | prod
S3_PORT | S3 TCP Port | 9000 | port
S3_USESSL | TLS | false | prod
S3_TILES_USER | user name S3 | luser_s3 | prod
S3_TILES_PASSWORD | user password S3 | N/A | prod
S3_TILES_BUCKET | tiles bucket | tiles | prod 
MDB_DATABASE_SERVER | MongoDB server hostname | 127.0.0.1 | prod
MDB_DATABASE_PORT | MongoDB serveur TCP Port | 27017 | prod 
MDB_DATABASE_NAME | MongoDB Challenges Database | challenges | prod
MDB_DATABASE_USER | MongoDB user name | ladmin_mdb | prod
MDB_DATABASE_PASSWORD | MongoDB user password | N/A | prod
LOG_LEVEL | niveau des Logs : error, verbose, debug | debug for dev<br>error for prod | prod
API_ENDPOINT | Endpoint de l'application | https://geocaptcha-api.mut-dev.ign.fr/
API_PORT | API TCP port | 3000 | prod
TOKEN_LIFETIME | lifetime captcha | 1h for debug<br>5mn for prod | prod
JWT_SECRET_KEY | secret key for encrypt challenge tokens with A256CBC-HS512 algorithm | N/A | prod


## pour générer un secret de 512 bits (JWT_SECRET_KEY): 

$ node dev/utils/prep_secrets.js


## Pour contribuer à l'application :

soutien à la construction de l'env. de développement : dev/DEV.md
