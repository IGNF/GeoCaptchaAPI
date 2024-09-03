# construire l'env. de travail pour les tests

## La méthode des noobs

Un docker-compose initialise tous les conteneurs nécessaires et peuple la base de données et le stockage S3 avec le jeu test initial.
Le compose est configuré pour fonctionner sur le réseau interne IGN (utilisation du proxy), à adapter en cas d'utilisation sur un autre environnement.

Le dépôt github hébergeant le code le l'API étant privé, les images ne sont pas disponible publiquement sur le registry <ghcr.io> , pour pouvoir utiliser les images geocaptcha, il faut se connecter au préalable au registry github avec un **P**ersonal**A**ccess**T**oken github , méthode [ici](https://docs.github.com/fr/packages/working-with-a-github-packages-registry/working-with-the-container-registry).

Se positionner dans le dossier 'dev'

`docker compose up -d`

=> *Attention, la commande `docker-compose` est différente (ancienne version indépendante) et ne fonctionnera pas*.

Surveiller les logs des différents composants, il y a 5 conteneurs, 3 actifs (mongo, minio, api) et 2 d'initialisation (minio-init et data-injection). Pour lister les conteneurs :

`docker ps -a -f name=geocaptcha`

Afficher les logs :

`docker logs -f geocaptcha_api`

ou

`docker logs -f geocaptcha_data-injection`

Par défaut, l'API est exposée sur le port 3000, vous pouvez donc accéder à la page de test depuis votre navigateur : <http://127.0.0.1:3000/api/v1/>, un jeu test (non vérifié) est importé automatiquement.

Si vous voulez accéder à une brique interne, il faut utiliser les IP du réseau geocaptcha. La commande suivante permet de trouver ces IP, ici **192.168.200.2** pour **minio** :

`docker network inspect dev_geocaptcha-dev`

```json
...
        "e6f247aa6584f108274552cd3c161a4ad7779dc2a59f98dcd2105fcb45415f1e": {
            "Name": "geocaptcha_minio",
            "EndpointID": "32efbf24c946b4054c88f1dfbd708364f144d0d1b55326844d647227b7f020cd",
            "MacAddress": "02:42:c0:a8:c8:02",
            "IPv4Address": "192.168.200.2/28",
            "IPv6Address": ""
        },
...
```

On peut donc utiliser le dashboard **minio** à cette adresse (votre IP sera probablement différente): <http://192.168.200.2:9001/>

Les identifiants nécéssaire pour se connecté au dashboard minio, à la base mongo et à l'API sont disponible sous forme de variables d'environnement au sein même du fichier **docker-compose.yaml**, par exemple : 

```yaml
...
  minio:
    image: bitnami/minio:2024.8.29
    container_name: geocaptcha_minio
    restart: always 
    environment:
      MINIO_ROOT_USER: root
      MINIO_ROOT_PASSWORD: pAssw0rd
...
```


En cas de problème ou tout simplement pour faire du ménage, il est possible de détruire la stack. Par défaut les volumes minio et mongodb seront sauvegardés.
Cette commande va supprimer la stack et tous les volumes non utilisés ou non nommés (Attention, y compris de vos autres stack !! )

`docker compose down && docker volume prune`

Si vous voulez repartir de zéro et également détruire les données minio et mongodb :

`docker volume rm dev_geocaptcha-minio dev_geocaptcha-mongo`

## La méthode des barbus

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

=> **Cette option deviens Obsolète avec le docker-compose global**

- NB 1 :  les données stockées dans les instances Mongo et MinIO ne sont pas persistantes. Il faudra repeupler les données à chaque lancement des instances
- NB 2 : avec chaque commande 'docker-compose -f ... up', lancer une commande docker-composer-f ... down pour détruire toutes les ressources et être certain de repartir avec un instance vierge !!!

### Configuration de l'env. de développement

se déplacer dans le répertoire dev/images

`$ cp env.default .env`

- reporter les mêmes valeurs que celles du .env à la racine du projet
  - modifier les valeurs : users, endpoints...
  - identifier les 3 secrets "changeme" et positionner les informations adéquates
- ajouter les credentials pour les accès ROOT au MinIO
- option : supprimer (si vous le voulez), la partie "# Application :" qui n'est pas utilisée pour configurer les instances MinIO et Mongo

### Installation de MinIO

NB : attention : lancer la commande dans un terminal à part ou ajouter -d pour passer l'exécution en tâche de fond

```bash
$ docker-compose -f minio-only.yaml down
$ docker-compose -f minio-only.yaml up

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

=> À ce stade, **MinIO est UP**

initialisation d'un Bucket et compte utilisateur avec l'outils mc:

```bash
$ wget https://dl.min.io/client/mc/release/linux-amd64/mc
$ sudo cp mc /usr/local/bin
$ sudo chmod a+x /usr/local/bin/mc
```

lancer le script d'initialisation (bucket + compte applicatif + policy) :

```bash
$ minio-init/tiles-init.sh
entrypoint.sh: ligne 9 : cd: minio-init: Aucun fichier ou dossier de ce nom
service MinIO : 127.0.0.1:9000/
admin MinIO : root_minio
Bucket tiles, user luser_minio
Added `geos3` successfully.
Bucket created successfully `geos3/tiles`.
Added user `luser_minio` successfully.
Created policy `letiler` successfully.
Attached Policies: [letiler]
To User: luser_minio
```

=> À ce stade, **MinIO est UP**, contient un **bucket** (S3_TILES_BUCKET) et un **user** (S3_TILES_KEY_ID / S3_TILES_KEY_SECRET) en lecture / écriture sur ce bucket

### Installation MongoDB

NB : attention : lancer la commande dans un terminal à part ou ajouter -d pour passer l'exécution en tâche de fond

```bash
$ docker-compose -f mdb-only.yaml down
$ docker-compose -f mdb-only.yaml up
```

=> À ce stade, **Mongo est UP** mais les collections sont vides :

- cusers : utilisateurs de l'application
- locations : captchas pré-générés
- sessions : challenges initiés par des appels à l'API

### Peuplement de l'application

Pré-requis :

- il faut que l'application soit lancée (API),
- ses deux backends accessibles (Mongo et MinIO),
- et les services Géoplateforme accessibles (Géocodage et WMTS).

se déplacer dans le répertoire dev/utils

```bash
$ mkdir .cache
$ cd .cache
$ cp ../captchas.default.json .captchas.json
$ cp ../cusers.default.json .cusers.json
```

modifier les fichiers :

**.cusers.json :**

- prévoir au moins un compte avec le rôle admin : les appID et apiKey peuvent être changés
- prévoir un compte pour chaque développeur d'application avec le rôle private

**.captchas.json :**

- les 20 plus beaux sites touristiques de France sont pré-rentrés
- ajoutez / modifiez à loisir... Il faut en laisser 1 au minimum...

Lancer la création des objets en BDD et sur S3:

```bash
$ npm run populates
$ echo $?
```

doit renvoyer 0 si tout s'est bien passé, 1 sinon
