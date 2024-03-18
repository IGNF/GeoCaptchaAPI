# construire l'env. de travail pour les tests 

## installation Node.JS

on récupère Latest LTS Version: ex : 18.2.0 (includes npm 8.19.2) :

$ wget https://nodejs.org/dist/v18.12.0/node-v18.12.0-linux-x64.tar.xz

décompresser dans un répertoire local (ex : ~/logiciels/)

dans ~/.profile :
```
# Nodejs
VERSION=v18.2.0
DISTRO=linux-x64
export PATH=~/logiciels/node-$VERSION-$DISTRO/bin:$PATH
```

$ . ~/.profile

***Proxy pour npm :***

$ npm config set https-proxy=http://proxy.ign.fr:3128/


## installation docker.io + docker-compose

$ sudo apt install docker-compose


***ajouter l'utilisateur dans le groupe docker (penser à se déconnecter / reconnecter) :***

$ sudo adduser david docker

$ mkdir ~/.docker/



$ sudo mkdir -p /etc/systemd/system/docker.service.d

/etc/systemd/system/docker.service.d/proxy.conf
```
[Service]
Environment="HTTP_PROXY=http://proxy.ign.fr:3128"
Environment="HTTPS_PROXY=https://proxy.ign.fr:3128"
```

$ sudo systemctl daemon-reload

$ sudo systemctl restart docker

$ systemctl show --property=Environment docker
```
Environment=HTTP_PROXY=http://proxy.ign.fr:3128/ HTTPS_PROXY=http://proxy.ign.fr:3128/
``` 

## on récupère le code :

$ git clone https://github.com/IGNF/GeocaptchaAPI.git

copier / coller env.default => .env

remplacer les <TODO> par des clefs et des mots de passe

## Créer l'environnement de travail en local :

aller dans le répertoire dev/images

copier le fichier env.default en .env

remplir les informations manquantes (marquées <TODO>)

### instancier le service MinIO :

$ docker-compose -f minio-standalone.yaml up
```
dcaudrelier@LNV1908P031-WSL:/mnt/d/david/sources/Geocaptcha/IGNF/GeocaptchaAPI/dev/images$ docker-compose  -f minio-standalone.yaml  up
Creating network "images_app-tiers" with driver "bridge"
Creating minio-srv ... done
Attaching to minio-srv
minio-srv    |  18:01:04.00 INFO  ==>
minio-srv    |  18:01:04.01 INFO  ==> Welcome to the Bitnami minio container
minio-srv    |  18:01:04.01 INFO  ==> Subscribe to project updates by watching https://github.com/bitnami/containers
minio-srv    |  18:01:04.01 INFO  ==> Submit issues and feature requests at https://github.com/bitnami/containers/issues
minio-srv    |  18:01:04.01 INFO  ==>
minio-srv    |  18:01:04.01 INFO  ==> ** Starting MinIO setup **
minio-srv    | minio 18:01:04.07 INFO  ==> Starting MinIO in background...
minio-srv    | minio 18:01:14.29 INFO  ==> Adding local Minio host to 'mc' configuration...
minio-srv    | minio 18:01:14.49 INFO  ==> Stopping MinIO...
minio-srv    |  18:01:14.58 INFO  ==> ** MinIO setup finished! **
minio-srv    |
minio-srv    | minio 18:01:14.60 INFO  ==> ** Starting MinIO **
minio-srv    | MinIO Object Storage Server
minio-srv    | Copyright: 2015-2024 MinIO, Inc.
minio-srv    | License: GNU AGPLv3 <https://www.gnu.org/licenses/agpl-3.0.html>
minio-srv    | Version: DEVELOPMENT.2024-01-16T16-07-38Z (go1.21.6 linux/amd64)
minio-srv    |
minio-srv    | Status:         1 Online, 0 Offline.
minio-srv    | S3-API: http://localhost:9000
minio-srv    | Console: http://172.27.0.2:9001 http://127.0.0.1:9001
minio-srv    |
minio-srv    | Documentation: https://min.io/docs/minio/linux/index.html
minio-srv    | Warning: The standard parity is set to 0. This can lead to data loss.
```

Pour peupler le stockage avec des challenges :

$ cd minio-init

$ ./tiles-init.sh
```
service MinIO : 127.0.0.1:9000/
admin MinIO : ladmin_minio
Bucket tiles, user luser_minio
Added `geos3` successfully.
Bucket created successfully `geos3/tiles`.
...ngr/Nantes-context.png: 7.19 MiB / 7.19 MiB ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ 9.91 MiB/s 0s
Added user `luser_minio` successfully.
Created policy `letiler` successfully.
Attached Policies: [letiler]
To User: luser_minio
```

### Instancier le service MongoDB

revenir dans le répertoire dev :

$ cd .. 

$ docker-compose -f mdb.yaml up

...

à ce stade, la base est initialisée avec 5 challenges et UP


pour vérifier (penser à mettre le mot de passe => yyy) :

$ docker exec -it mongo-srv mongosh "mongodb://ladmin_mdb:xxxx@127.0.0.1:27017/admin"

admin> show databases;
```
admin       100.00 KiB
challenges   40.00 KiB
config       72.00 KiB
local        72.00 KiB
```

admin> use challenges
```
switched to db challenges
```

challenges> db.locations.countDocuments()
```
5
```

challenges> exit()


## lancement :

revenir à la racine du projet :

$ npm run coverage

lancement de l'application (avec nodemon) :

copier le fichier dev/images/.env à la racine du projet 

$ npm run api-dev
```
> geocaptcha@1.0.0 api-dev
> nodemon src/bin/www

[nodemon] 3.0.2
[nodemon] to restart at any time, enter `rs`
[nodemon] watching path(s): *.*
[nodemon] watching extensions: js,mjs,cjs,json
[nodemon] starting `node src/bin/www.js`

info: loglevel => debug

...

2024-01-19T13:43:17.536Z : debug : end of start : on the road again...
```


$ curl http://127.0.0.1:3000/health
```
{"health":"OK"}
```