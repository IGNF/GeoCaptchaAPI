# GeoCaptcha

Ce document présente la configuration minimal pour deployer le captcha.


## Configuration :

.env (example: env.default) :

variable | description | default
----- | ----- | -----
S3_ENDPOINT | S3 Endpoint | 127.0.0.1
S3_PORT | S3 TCP Port | 9000
S3_USESSL | TLS | false for debug<br>true for prod
S3_TILES_KEY_ID | user name S3 | luser_minio
S3_TILES_KEY_SECRET | user password S3 | <changeme(RW bucket access)>
S3_REGION | S3 region ('us-east-1' for MinIO instance, provided region for cloud services) | us-east-1
S3_TILES_BUCKET | tiles bucket | tiles
MDB_DATABASE_SERVER | MongoDB server hostname | 127.0.0.1
MDB_DATABASE_PORT | MongoDB serveur TCP Port | 27017
MDB_DATABASE_NAME | MongoDB Challenges Database | challenges
MDB_DATABASE_USER | MongoDB user name | ladmin_mdb
MDB_DATABASE_PASSWORD | MongoDB user password | <changeme(RW collections access)> | 
MDB_CLUSTER_CONNECTION | MongoDB connection rule (Mongo+srv:// or mongodb://) | false for debug<br>true for <prod> 
LOG_LEVEL | niveau des Logs : error, verbose, debug | debug for dev<br>error for prod
API_ENDPOINT | API Endpoint | http://127.0.0.1:3000
API_PORT | API TCP port | 3000
API_BASE_URL | default path for Endpoint API | /api/v1
API_USE_SSL | false for debug<br>true for prod | false
TOKEN_LIFETIME | lifetime captcha | 1h for debug<br>5mn for prod
JWT_SECRET_KEY | secret key for encrypt challenge tokens with A256CBC-HS512 algorithm | <changeme(512 bits at least / alphanumeric caracters only)>
NODE_ENV | node environnement | production 
REVERSE_PROXY | not used for technical matters | false | 
REVERSE_PROXY_ADDR | not used for technical matters | 123.123.123.123
HTTPS_PROXY | false | true for HTTPS_PROXY_URL use in HTTPS calls (geocoding for example)
HTTPS_PROXY_URL | HTTPS Proxy URL for HTTPS requests (geocoding for example) | N/A | 
TEST_API | Endpoint API is "remote" (aka instancied) or "expressjs"  (aka Supertest executes Endpoint) | remote or expressjs
TEST_ENDPOINT | Endpoint API (ex: https://geocaptcha-api.mut-dev.ign.fr) or undefined (if TEST_API == 'expressjs') | undefined
TEST_BASE_URL | base path | /api/v1 
TEST_PROXY | true if HTTPS proxy or false | false
TEST_PROXY_URL | Proxy URL (ex: http://proxy.ign.fr:3128/) or undefined (be careful : Mocha / Supertest not using https_proxy env variable) | undefined 

## Installation

$ npm ci --omit-dev


## 512 bits secret generation for JWT_SECRET_KEY: 

$ node dev/utils/prep_secrets.js


## for developpers :

development environnement installation on local computer (Linx / Debian)

[dev environment](/doc/developpeur/installation.md)
