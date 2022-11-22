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


## Proxy pour npm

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


## Préparer le fichier environnement :

dans le répertoire dev/images :

.env
```
MONGO_INITDB_ROOT_USERNAME=ladmin
MONGO_INITDB_ROOT_PASSWORD=aaa

MDB_DATABASE_NAME=challengesDB
MDB_DATABASE_USER=challenger
MDB_DATABASE_PASSWORD=xxx
MDB_DATABASE_COLLECTION=challenges

MINIO_ROOT_USER=ladmin
MINIO_ROOT_PASSWORD=yyy

MINIO_TILES_USER=letiler
MINIO_TILES_PASSWORD=zzz
MINIO_TILES_BUCKET=tiles
```



## installation MongoDB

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



## installation npm

dans le répertoire source :

$ npm install 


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



## installation de l'instance Node :

$ cd sources/captcha

$ npm init

$ npm install -P express


CE : Il n'est aps nécéssaire d'utiliser un moteur de rendu vu l'appli que nous avons à faire (en plus jade est déprécié et est devenu PUG)

Lors de l'installation d'un module NPM, il faut indiquer si c'est pour le serveur ou pour le développement uniquement : 
 npm install -P  => ajoute la dépendance dans le package.json
 npm install -D  => ajoute la dépendance de dev dans le package.json

 On peut travailler avec nodemon qui va "surveiller" nos fichier et reload le server en cas de changements.

 ```
 npm install -D nodemon
 ```
  on lance ensuite le server en mode dev avec la commande `nodemon api/bin/www`  dans le script package.json ad-hoc

J'ai mis à jour l'express pour diffuser mon premier jet d'IHM en statique

`npm  run api-dev` 

## ESLINT

david@pcdudav:~/sources/captcha$ npm init @eslint/config
Need to install the following packages:
  @eslint/create-config@0.4.1
Ok to proceed? (y) y
✔ How would you like to use ESLint? · style
✔ What type of modules does your project use? · commonjs
✔ Which framework does your project use? · none
✔ Does your project use TypeScript? · No / Yes
✔ Where does your code run? · browser, node
✔ How would you like to define a style for your project? · guide
✔ Which style guide do you want to follow? · airbnb
✔ What format do you want your config file to be in? · YAML
Checking peerDependencies of eslint-config-airbnb-base@latest
The config that you've selected requires the following dependencies:

eslint-config-airbnb-base@latest eslint@^7.32.0 || ^8.2.0 eslint-plugin-import@^2.25.2
✔ Would you like to install them now? · No / Yes
✔ Which package manager do you want to use? · npm
Installing eslint-config-airbnb-base@latest, eslint@^7.32.0 || ^8.2.0, eslint-plugin-import@^2.25.2

added 24 packages, and audited 433 packages in 3s

79 packages are looking for funding
  run `npm fund` for details

found 0 vulnerabilities
Successfully created .eslintrc.yml file in /home/david/sources/captcha


