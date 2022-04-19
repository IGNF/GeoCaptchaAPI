# construire l'env.  de travail

## installation Node.JS

on récupère Latest LTS Version: 16.14.2 (includes npm 8.5.0) :

$ wget https://nodejs.org/dist/v16.14.2/node-v16.14.2-linux-x64.tar.xz

décompresser dans un répertoire local (~/logiciels/)

dans ~/.profile :
```
# Nodejs
VERSION=v16.14.2
DISTRO=linux-x64
export PATH=~/logiciels/node-$VERSION-$DISTRO/bin:$PATH
```
$ . ~/.profile


## Proxy pour npm

$ npm config set https-proxy=http://proxy.ign.fr:3128/




## installation MongoDB

dans le repértoire sources

$ docker pull mongo mongo-express

$ docker-compose -f admin/dev/mdb.yml up

http://127.0.0.1:8081/ => interface d'administration MongoDB
mongodb://127.0.0.1:27017/  => interface instance MongoDB
compte / mdp : root / example

## installation npm

dans le répertoire source :

$ npm init

$ npm install express

$ npx express-generator api
```
  warning: the default view engine will not be jade in future releases
  warning: use `--view=jade' or `--help' for additional options


   create : api/
   create : api/public/
   create : api/public/javascripts/
   create : api/public/images/
   create : api/public/stylesheets/
   create : api/public/stylesheets/style.css
   create : api/routes/
   create : api/routes/index.js
   create : api/routes/users.js
   create : api/views/
   create : api/views/error.jade
   create : api/views/index.jade
   create : api/views/layout.jade
   create : api/app.js
   create : api/package.json
   create : api/bin/
   create : api/bin/www

   change directory:
     $ cd api

   install dependencies:
     $ npm install

   run the app:
     $ DEBUG=api:* npm start

```

inclure les paquets de api/package.json dans package.json

$ rm  api/package.json

