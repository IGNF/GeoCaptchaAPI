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

$ sudo mkdir -p /etc/systemd/system/docker.service.d

$ sudo systemctl daemon-reload

$ sudo systemctl restart docker

 systemctl show --property=Environment docker
```
Environment=HTTP_PROXY=http://proxy.ign.fr:3128/ HTTPS_PROXY=http://proxy.ign.fr:3128/
``` 

## on récupère le code :

$ git clone https://gitlab.gpf-tech.ign.fr/bac-a-sable-mars/captcha/geocaptcha.git

$ git checkout develop

copier / coller env.default => .env

remplacer les <TODO> par des clefs et des mots de passe


## Créer l'environnement de travail en local :

### opérations initiales :

réseau de services pour les backends :

$ docker network create app-tiers
``` 
5a7fac2c342dd99883c77e5c4506f6ae2beca5fee39d21ac920f37feeb6e8094
``` 

$ docker network ls
``` 
NETWORK ID     NAME        DRIVER    SCOPE
5a7fac2c342d   app-tiers   bridge    local
a9c50d1646ac   bridge      bridge    local
cbfeb35aba38   host        host      local
8648fc9bfbda   none        null      local
``` 

copier .env dans dev/images

aller dans le répertoire dev/images

### instancier le service MinIO :

$ docker-compose -f minio-simple.yaml up
``` 
Creating network "images_app-tiers" with driver "bridge"
Creating minio-srv ... done
Creating init_minio_on_startup ... done
Attaching to minio-srv, init_minio_on_startup
minio-srv        |  09:14:19.24
minio-srv        |  09:14:19.24 Welcome to the Bitnami minio container
minio-srv        |  09:14:19.24 Subscribe to project updates by watching https://github.com/bitnami/containe
rs
minio-srv        |  09:14:19.25 Submit issues and feature requests at https://github.com/bitnami/containers/
issues
minio-srv        |  09:14:19.25
minio-srv        |  09:14:19.26 INFO  ==> ** Starting MinIO setup **
minio-srv        | minio 09:14:19.32 INFO  ==> Starting MinIO in background...
init_minio_on_startup | Added `geos3` successfully.
init_minio_on_startup | Bucket created successfully `geos3/tiles`.
init_minio_on_startup | `/docker-entrypoint/pngr/Combs-la-ville-01-01.png` -> `geos3/tiles/Combs-la-ville-01
-01.png`
init_minio_on_startup | `/docker-entrypoint/pngr/Combs-la-ville-01-00.png` -> `geos3/tiles/Combs-la-ville-01
-00.png`
init_minio_on_startup | `/docker-entrypoint/pngr/Combs-la-ville-01-02.png` -> `geos3/tiles/Combs-la-ville-01
-02.png`
init_minio_on_startup | `/docker-entrypoint/pngr/Combs-la-ville-01-03.png` -> `geos3/tiles/Combs-la-ville-01
-03.png`

...

init_minio_on_startup | `/docker-entrypoint/pngr/Nantes-04-01.png` -> `geos3/tiles/Nantes-04-01.png`
init_minio_on_startup | `/docker-entrypoint/pngr/Nantes-04-02.png` -> `geos3/tiles/Nantes-04-02.png`
init_minio_on_startup | `/docker-entrypoint/pngr/Nantes-04-03.png` -> `geos3/tiles/Nantes-04-03.png`
init_minio_on_startup | `/docker-entrypoint/pngr/Nantes-context.png` -> `geos3/tiles/Nantes-context.png`
init_minio_on_startup | Total: 7.19 MiB, Transferred: 7.19 MiB, Speed: 12.16 MiB/s
init_minio_on_startup | Added user `luser_minio` successfully.
init_minio_on_startup | Created policy `letiler` successfully.
init_minio_on_startup | Attached Policies: [letiler]
init_minio_on_startup | To User: luser_minio
init_minio_on_startup exited with code 0
minio-srv        | minio 09:14:24.37 INFO  ==> Adding local Minio host to 'mc' configuration...
minio-srv        | minio 09:14:24.52 INFO  ==> Stopping MinIO...
minio-srv        |  09:14:24.69 INFO  ==> ** MinIO setup finished! **
minio-srv        |
minio-srv        | minio 09:14:24.70 INFO  ==> ** Starting MinIO **
minio-srv        | MinIO Object Storage Server
minio-srv        | Copyright: 2015-2023 MinIO, Inc.
minio-srv        | License: GNU AGPLv3 <https://www.gnu.org/licenses/agpl-3.0.html>
minio-srv        | Version: DEVELOPMENT.2023-10-16T04-13-43Z (go1.20.10 linux/amd64)
minio-srv        |
minio-srv        | Status:         1 Online, 0 Offline.
minio-srv        | S3-API: http://localhost:9000
minio-srv        | Console: http://172.25.0.2:9001 http://127.0.0.1:9001
minio-srv        |
minio-srv        | Documentation: https://min.io/docs/minio/linux/index.html
minio-srv        | Warning: The standard parity is set to 0. This can lead to data loss.


### Instancier le service MongoDB

$ docker-compose -f mdb.yaml up

...

à ce stade, la base est initialisée avec 5 challenges et UP


pour vérifier (penser à mettre le mot de passe => yyy) :

$ docker exec -it mongo-srv mongosh "mongodb://ladmin_mdb:xxxx@127.0.0.1:27017/admin"

admin> show databases;
̀̀̀```
admin       100.00 KiB
challenges   40.00 KiB
config       72.00 KiB
local        72.00 KiB
```

admin> use challenges
̀̀̀```
switched to db challenges
̀̀̀```

challenges> db.locations.countDocuments()
̀̀̀```
5
̀̀̀```

challenges> exit()


## lancement :

revenir à la racine du projet :

$ npm run coverage

lancement de l'application (avec nodemon) :

$ npm run api-dev