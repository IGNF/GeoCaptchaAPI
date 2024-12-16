# construire l'env. de travail pour les testst

Vous puvez également lancer le projet en utilisant [Docker](../installation-docker.md)

## La méthode Hardu

### installation Node.JS

on récupère Latest LTS Version:

`$ wget https://nodejs.org/dist/v20.12.2/node-v20.12.2-linux-x64.tar.xz`

décompresser dans un répertoire local (ex : ~/logiciels/)

`$ tar xf node-v20.12.2-linux-x64.tar.xz`

dans ~/.profile :

```bash
# Nodejs
VERSION=v20.12.2
DISTRO=linux-x64
export PATH=~/logiciels/node-$VERSION-$DISTRO/bin:$PATH
```

charger la configuration

`$ . ~/.profile`

vérifier :

```bash
$ node --version
v20.12.2
```

***Proxy pour npm :***

`$ npm config set https-proxy=http://proxy.ign.fr:3128/`

### installation de l'application

```bash
$ git clone https://github.com/IGNF/GeocaptchaAPI.git

Clonage dans 'GeocaptchaAPI'...
Username for 'https://github.com': ledav-perso
Password for 'https://ledav-perso@github.com': 
remote: Enumerating objects: 1685, done.
remote: Counting objects: 100% (510/510), done.
remote: Compressing objects: 100% (261/261), done.
remote: Total 1685 (delta 255), reused 463 (delta 233), pack-reused 1175
Réception d'objets: 100% (1685/1685), 16.76 Mio | 25.20 Mio/s, fait.
Résolution des deltas: 100% (746/746), fait.

$ git switch -c dev --track origin/dev

```

la branche 'dev' est paramétrée pour suivre 'origin/dev'.
Basculement sur la nouvelle branche 'dev'

```bash
$ npm install

npm WARN deprecated phin@2.9.3: Package no longer supported. Contact Support at https://www.npmjs.com/support for more info.
added 505 packages, and audited 506 packages in 6s
84 packages are looking for funding
  run `npm fund` for details
8 vulnerabilities (5 moderate, 3 critical)
To address all issues (including breaking changes), run:
  npm audit fix --force
Run `npm audit` for details.
```

### Configuration de l'application

`$ cp env.default .env`

- modifier les valeurs : users, endpoints...
- identifier les 3 secrets "changeme" et positionner les informations adéquates

NB : il est possible de construire des variables d'environnement pour remplacer tout ou partie du fichier .env

### pour générer un secret de 512 bits (JWT_SECRET_KEY):

```bash
$ node dev/utils/prep_secrets.js

0ea893af9ee35c543dc93b3cebaae58f640c7b6eeeceb4ea65af365581dc5fcaa31aeea39ec729312071a85a969511a922ec923fa16a75f2f9447ae9a033e5b6
```

### Lancement de l'application

à la racine du projet :

```bash
$ npm run api-dev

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

**tester l'application avec curl :**

`$ curl --noproxy '*' http://localhost:3000/api/v1/health`

```json
{"health":"OK","db":"connection : KO","objects":"connection : KO"}
```

**tester l'application avec Swagger :**

dans le navigateur : http://localhost:3000/api/v1/api-doc

![Afficher le swagger de l'API](doc/Geocaptcha_api-doc.png)

=> ***L'APPLICATION EST PRÊTE***

### Option : construction de l'env. de développement

### Configuration de l'env. de développement

se déplacer dans le répertoire dev/images

NB : attention : lancer la commande dans un terminal à part ou ajouter -d pour passer l'exécution en tâche de fond

```
$ docker compose --env-file ../.env  -f compose-backends.yaml up
```

### Peuplement de l'application

Pré-requis :

- il faut que l'application soit lancée (API),
- ses deux backends accessibles (Mongo et MinIO),
- et les services Géoplateforme accessibles (Géocodage et WMTS).

se déplacer à la racine du Projet

```bash
$ mkdir jobs
$ cd jobs
$ cp ../src/jobs/kingpins.default.json kingpins.json
$ cp ../src/jobs/cusers.default.json cusers.json
```

modifier les fichiers :

**cusers.json :**

- prévoir au moins un compte avec le rôle admin : les appID et apiKey peuvent être changés
- prévoir un compte pour chaque développeur d'application avec le rôle private

**captchas.json :**

- les 20 plus beaux sites touristiques de France sont pré-rentrés
- ajoutez / modifiez à loisir... Il faut en laisser 1 au minimum...

Lancer la création des objets en BDD et sur S3:

```bash
$ npm run populates
$ echo $?
```

doit renvoyer 0 si tout s'est bien passé, 1 sinon
