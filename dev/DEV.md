# construire l'env. de travail en local 

## installation Node.JS

on récupère Latest LTS Version: 18.2.0 (includes npm 8.19.2) :

$ wget https://nodejs.org/dist/v18.12.0/node-v18.12.0-linux-x64.tar.xz

décompresser dans un répertoire local (~/logiciels/)

dans ~/.profile :
```
# Nodejs
VERSION=v18.2.0
DISTRO=linux-x64
export PATH=~/logiciels/node-$VERSION-$DISTRO/bin:$PATH
```

$ . ~/.profile


## Proxy pour npm

$ npm config set https-proxy=http://proxy.ign.fr:3128/


## installation docker.io + docker-compose

$ sudo apt install docker-compose


***ajouter l'utilisateur dans le groupe docker (penser à se déconnecter / reconnecter) :***

$ sudo adduser david docker


***configuration proxy :***

Créer ~/.docker/config.json
```
{
  "proxies":
     { "default":
       { "httpProxy": "http://proxy.ign.fr:3128/",
         "httpsProxy": "http://proxy.ign.fr:3128/"
       }
     }
}
```

$ sudo systemctl daemon-reload

$ sudo systemctl restart docker

$ systemctl show --property=Environment docker
```
Environment=HTTP_PROXY=http://proxy.ign.fr:3128/ HTTPS_PROXY=http://proxy.ign.fr:3128/
``` 


## Préparer le fichier des secrets :

dans le répertoire dev/images :

copier env.default en .env et peupler les paramètres (mots de passe, tokens) en conséquence.

Liste des paramètres :

| paramètre | valeur par défaut | définition |
| ---- | ---- | ---- |
| MONGO_INITDB_ROOT_USERNAME | ladmin | MONGO root username |
| MONGO_INITDB_ROOT_PASSWORD | <TODO> | MONGO root password |
| MDB_DATABASE_NAME | challengesDB | MONGO database name |
| MDB_DATABASE_USER | challenger | MONGO user name |
| MDB_DATABASE_PASSWORD | <TODO> | MONGO user password |
| MDB_DATABASE_COLLECTION | locations | collection hébergeant les lieux des challenges |
| MINIO_ROOT_USER | ladmin | MINIO root |
| MINIO_ROOT_PASSWORD | <TODO> | MINIO root password |
| MINIO_TILES_USER | letiler | MINIO user name |
| MINIO_TILES_PASSWORD | <TODO> | MINIO user password |
| MINIO_TILES_BUCKET| tiles | nom du bucket hébergeant les pngs


## installation MongoDB

dans le repértoire dev/images

$ docker pull mongo

$ docker-compose -f mdb.yaml up -d

à ce stade, la base est initialisée avec 5 challenges et UP avec accès via l'URL MDB_URI dans .env

pour vérifier (penser à mettre le mot de passe => yyy) :

$ docker exec -it mongo-srv mongosh "mongodb://ladmin:yyy@127.0.0.1:27017/admin"


pour sortir quand vous êtes fatigués :

admin> exit



## installation MinIO


dans le répertoire dev/images

$ docker pull minio/minio:RELEASE.2022-09-25T15-44-53Z

$ docker pull minio/mc:latest

$ docker-compose -f minio-simple.yaml up

