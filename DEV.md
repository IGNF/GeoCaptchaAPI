# construire l'env.  de travail

## installation Node.JS

on récupère Latest LTS Version: 16.14.2 (includes npm 8.5.0) :

$ wget https://nodejs.org/dist/v16.14.2/node-v16.14.2-linux-x64.tar.xz

décompresser dans un répertoire local (~/logiciels/)

dans ~/.bashrc :
```
# Nodejs
VERSION=v16.14.2
DISTRO=linux-x64
export PATH=~/logiciels/node-$VERSION-$DISTRO/bin:$PATH
```
$ . ~/.profile


## Proxy pour npm

$ npm config set https-proxy=http://proxy.ign.fr:3128/


## installation docker.io + docker-compose

$ sudo apt install docker-compose


***ajouter l'utilisateur dans le groupe docker (penser à se déconnecter / reconnecter) :***

$ sudo adduser david docker


***configuration proxy :***

Configuration du Proxy à l'intérieur des conteneurs, NB : à ne pas faire forcément si les instances des conteneurs doivent communiquer directement entre elles...

stratégie pour la stack de dév : tous les conteneurs auront un hostname dans le domaine .local (mongo-srv.local, minio-srv.local...)


Créer ~/.docker/config.json
```
{
  "proxies":
  {
    "default":
    {
      "httpProxy":    "http://proxy.ign.fr:3128/",
      "httpsProxy":   "http://proxy.ign.fr:3128/",
      "noProxy":      ".local, 127.0.0.0/8"
    }
  }
}
```


Configuration Proxy pour les commandes Docker (docker pull ...)

$ sudo mkdir -p /etc/systemd/system/docker.service.d

dans le fichier /etc/systemd/system/docker.service.d/http-proxy.conf :
```
[Service]
Environment="HTTP_PROXY=http://proxy.example.com:80"
Environment="HTTPS_PROXY=https://proxy.example.com:443"
Environment="NO_PROXY=localhost,127.0.0.1,docker-registry.example.com,.corp"

```

$ sudo systemctl daemon-reload

$ sudo systemctl restart docker

$ systemctl show --property=Environment docker
```
Environment=HTTP_PROXY=http://proxy.ign.fr:3128 HTTPS_PROXY=http://proxy.ign.fr:3128 NO_PROXY=localhost,127.0.0.0/8,.local
```


## configuration docker-compose

tous les éléments de configuration et les secrets nécessaires à docker-compose sont placés dans un fichier .env à placer dans le répertoire images

voici un squelette de fichier .env avec les valeurs à changer (à vos claviers) :

admin/images/.env
```
#############
# MONGO environment variables

MONGO_INITDB_ROOT_USERNAME=ladmin
MONGO_INITDB_ROOT_PASSWORD=ToutVaPourLeMieux
MONGO_INITDB_DATABASE=admin
ME_CONFIG_MONGODB_ADMINUSERNAME=root
ME_CONFIG_MONGODB_ADMINPASSWORD=example
ME_CONFIG_MONGODB_URL=mongodb://ladmin:ToutVaPourLeMieux@mongo-srv.local:27017/
MONGO_CHALLENGER_USER_RW=challenger_w
MONGO_CHALLENGER_PWD_RW=?BiJk;@"SJ/pq4


#############
# MINIO environment variables

MINIO_SERVER=minio-srv.local
MINIO_PORT=9000
MINIO_ROOT_USER=ladmin
MINIO_ROOT_PASSWORD=ToutVaPourLeMieux
MINIO_USER=tiler
MINIO_PASSWORD=n658LFKjGMAlLDTRYHaI8DxVpdNPoonmCOF2BxnP77gK7YP8Ff
RO_ACCESS_KEY=1Gcc62Vf7krrZrarK5aU7C3WqDVAb13Xy
RO_SECRET_KEY=L3yiqjNnchupe8vxh3bgq2Ytzh9aENSCNrpCdJhMXPhMTJaJuA1C
RW_ACCESS_KEY=wfu5MmvJO8UR1U7kzIRdvI0tJvlOl0ex73pUDiB5dbrXZQEmBc
RW_SECRET_KEY=jma7GHWffCKVud3ZDxuswdJgNxYWkiRcQgHEObuTZnppXPXBAd
```

Le fichier .env ne sert qu'à construire l'env. de test en local.

En production, la configuration est gérée par node-config (cf. README.md)


## installation MongoDB

dans le répertoire admin/images

$ docker-compose -f mdb.yaml up

à ce stade, la base est initialisée avec 5 challenges

pour vérifier : http://127.0.0.1:8081, Collection : locations

accès shell :

$ docker-compose -f mdb-client.yaml up -d

$ docker-compose -f mdb-client.yaml exec mongo-client /bin/sh
```
#
```

# mongosh "mongodb://${MONGO_INITDB_ROOT_USERNAME}:${MONGO_INITDB_ROOT_PASSWORD}@mongo-srv.local:27017"



## installation MinIO (version 1 instance => minio-simple.yaml)

dans le répertoire admin/images

$ docker-compose -f minio-simple.yaml up

à ce stade, une instance MinIO est initialisée avec les images présentes dans le répertoire minio-init/png

pour vérifier :

$ docker-compose -f minio-client.yaml up -d

$ docker-compose -f minio-client.yaml exec minio-client /bin/sh
```
sh-4.4#
```

sh-4.4# mc alias set geos3 http://$MINIO_SERVER:$MINIO_PORT/ $MINIO_ROOT_USER $MINIO_ROOT_PASSWORD
```
Added `geos3` successfully.
```

sh-4.4# mc stat geos3/tiles/Nantes-04.png
``̀
Name      : Nantes-04.png
Date      : 2022-08-01 11:42:35 UTC
Size      : 59 KiB
ETag      : 2fab0aad8732ee95c7a1d9a39865b3a1
Type      : file
Metadata  :
  Content-Type: image/png

```

pour sortir quand vous êtes fatigués :

sh-4.4# exit




## installation npm

dans le répertoire source :

$ npm install

***paquets chargés à partir package.json***
***package-lock.json à commmiter ? => il semble que oui pour être certain d'utiliser les mêmes versions partout***


## paramétrage de l'env. de dév.

aller dans admin/dev/.env
```
MDB_URI="mongodb://challenger:touTvApouRlEmieuX@localhost:27017/challengesDB"
http_proxy="http://proxy.ign.fr:3128/"
collection_name="Challenges"
challenges_schema="challenges_schema.json"
base_path="/home/david/sources/GeoCaptcha"
```

- MDB_URI           => l'URI MongoDB avec la database ChallengesDB
- http_proxy        => le proxy   
- collection_name   => le nom de la collection
- challenges_schema => le nom du fichier JSON qui contient le schéma des Challenges dans MongoDB
- base_path         => répertoire racine du dépôt GIT



## installation de Express :

NB : inutile car versionné dans le GIT


$ cd ~david/sources/geocaptcha

$ npm init

$ npm install -P express

$ npm install -P geoportal-access-lib

$ npx express-generator

$ npx express-generator --git src
``̀
  warning: the default view engine will not be jade in future releases
  warning: use `--view=jade' or `--help' for additional options


   create : src/
   create : src/public/
   create : src/public/javascripts/
   create : src/public/images/
   create : src/public/stylesheets/
   create : src/public/stylesheets/style.css
   create : src/routes/
   create : src/routes/index.js
   create : src/routes/users.js
   create : src/views/
   create : src/views/error.jade
   create : src/views/index.jade
   create : src/views/layout.jade
   create : src/.gitignore
   create : src/app.js
   create : src/package.json
   create : src/bin/
   create : src/bin/www

   change directory:
     $ cd src

   install dependencies:
     $ npm install

   run the app:
     $ DEBUG=src:* npm start
```

CE : Il n'est pas nécessaire d'utiliser un moteur de rendu vu l'appli que nous avons à faire (en plus jade est déprécié et est devenu PUG)

Lors de l'installation d'un module NPM, il faut indiquer si c'est pour le serveur ou pour le développement uniquement :

$ npm install -P ...   => ajoute la dépendance dans le package.json

$ npm install -D ...   => ajoute la dépendance de dev dans le package.json

On peut travailler avec nodemon qui va "surveiller" nos fichier et reload le server en cas de changements.

 ```
$ npm install -D nodemon
 ```

on lance ensuite le server en mode dev avec la commande `nodemon api/bin/www`  dans le script package.json ad-hoc

J'ai mis à jour l'express pour diffuser mon premier jet d'IHM en statique

`npm  run api-dev`
