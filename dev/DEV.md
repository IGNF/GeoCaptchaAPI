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


## Créer l'environnement de travail en local :

instancier les services Mongo et MinIO :

$ docker-compose -f dev/images/backend.yaml up

instancier les jeux tests :

$ npm run init-qa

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


## lancement des tests :

$ npm run coverage
