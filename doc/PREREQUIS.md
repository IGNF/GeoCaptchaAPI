# Construction d'un environnement de développement sur le poste de travail

![schéma de principe](./developpeur/local_dev_environment-drawio.png)


# Pré-requis

- Poste de travail Debian (Stable / Testing) ou Ubuntu LTS 
- Installation d'une solution de conteneurisation compatible avec l'interface Docker
- Installation de Node.JS, dernière version LTS disponible
- Navigateur
- Terminal bash


NB : les environnements Ubuntu LTS et Debian Testing sont utilisés à ce jour par les développeurs


## Installation solution de conteneurisation

Nous utilisons la procédure fournie par Docker : https://docs.docker.com/engine/install/

A l'issue de l'installation, penser à appliquer les procédures indiquées dans https://docs.docker.com/engine/install/linux-postinstall/ pour ajouter votre compte au groupe docker.

Puis redémarrage système


## Installation de Node.JS

Vous pouvez regarder vers nvm pour faciliter l'installation et la mise à jour : https://nodejs.org/en/download

Suivez la procédure proposée, mais substituez les deux commandes suivantes :

remplacer :

$ nvm install VV

par

$ nvm install --lts

Puis fermeture / réouverture de la session


# Installation de l'application

NB : On considère pour la suite que l'application est installée dans le répertoire /sources/IGNF


## cloner le dépôt Git

$ cd /sources/IGNF

$ git clone https://github.com/IGNF/GeocaptchaAPI.git


## installer les modules Node.JS

$ cd GeocaptchaAPI

$ npm install


## configurer l'application

$ cp env.default .env

editer .env pour répondre à vos besoins

Le fichier env.default n'est pas utilisable en production mais peut servir tel quel comme environnement de développement local.


## construire la librairie cliente

$ npm run ui-build


## exécuter le linter Javascript

$ npm run lint

Un fichier /sources/IGNF/GeocaptchaAPI/qa/report-eslint.html est généré

## exécuter les tests fonctionnels

$ npm run coverage

Un fichier /sources/IGNF/GeocaptchaAPI/qa/coverage/index.html est généré avec la couverture de code

Un fichier /sources/IGNF/GeocaptchaAPI/qa/mocha/mochawesome.html est généré avec le rapport de test

## exécuter l'application

$ npm run api-dev

L'application est maintenant accessible à l'URL http://127.0.0.1:3000/api/v1

NB 1 : si vous avez modifé les paramètres du fichier .env, il est possible que l'URL soit différente.

NB 2 : à ce stade, l'application tourne, mais elle ne possède pas ses backends : aucun captcha n'est disponible !


# Installation des backends

dans un nouveau terminal :

$ cd /sources/IGNF/GeocaptchaAPI/dev

$ docker compose --env-file ../.env -f compose-backends.yaml up

A ce stade, un backend S3 basé sur MinIO et un backend MongoDB sont disponibles.


# Initialisation des backends

Après avoir lancé les backends, nous devons maintenant :

## initier la base des captchas

dans le répertoire : /sources/IGNF/GeocaptchaAPI/src/jobs/

- prendre le fichier préconfiguré : kingpins-examples.json; Il contient une base de 8 captchas prêts à l'emploi
- ou prendre le fichier kingpins.default.json; il contient un template de captchas à créer soi-même

le fichier doit être renommé kingpins.json et enregistré dans le répertoire /sources/IGNF/GeocaptchaAPI/jobs/


## créer le super user admin et un compte d'application cliente

prendre le fichier /sources/IGNF/GeocaptchaAPI/src/jobs/cusers.default.json

adapter son contenu (à minima, modifier l'API Key)

enregistrer le fichier : /sources/IGNF/GeocaptchaAPI/src/jobs/cusers.json


## créer les ressources cusers et captchas

dans un nouveau terminal :

$ cd /sources/IGNF/GeocaptchaAPI

$ npm run populates

