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



## installation MongoDB

dans le repértoire admin/dev

$ docker pull mongo mongo-express

$ docker-compose -f mdb.yml up

$ docker exec -it mongo-srv mongosh "mongodb://ladmin:ToutVaPourLeMieux@127.0.0.1:27017/admin"

pour sortir :

admin> exit


## installation npm

dans le répertoire source :

$ npm install 

***paquets chargés à partir package.json***
***package-lock.json à commmiter ? => il semble que oui pour être certain d'utiliser les mêmes versions partout*** 
