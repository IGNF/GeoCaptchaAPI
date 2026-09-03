![Beta](https://img.shields.io/badge/status-BETA-yellow)

# GéoCaptcha

## Description

**GéoCaptcha** est un système innovant de CAPTCHA qui propose des défis de Turing basés sur les données IGN. Nos défis sont conçus pour être ludiques et accessibles au plus grand nombre, tout en offrant une sécurité efficace contre les bots.

👉 **[Essayez la démo ici](https://geocaptcha.ign.fr/api/v1/)** 👈

Le système est dépourvu de technologie de traçage ou de cookie intrusif, assurant ainsi un respect total de la vie privée de ses utilisateurs.

## 🚀 Statut du projet : BETA  
Ce projet est actuellement en phase **BETA**.  
Il peut contenir des bugs et est susceptible de changer. N’hésitez pas à contribuer et à remonter les problèmes rencontrés !

## Table des matières
- [GéoCaptcha](#géocaptcha)
  - [Description](#description)
  - [🚀 Statut du projet : BETA](#-statut-du-projet--beta)
  - [Table des matières](#table-des-matières)
  - [Fonctionnalités principales](#fonctionnalités-principales)
  - [Défis disponibles](#défis-disponibles)
  - [Utilisation](#utilisation)
  - [Déploiement](#déploiement)
  - [Technologies Utilisées](#technologies-utilisées)
  - [Contribuer](#contribuer)
  - [Licence](#licence)
  - [Contact](#contact)

## Fonctionnalités principales

- **Respect de la vie privée** : Aucun traçage ou cookie invasif n'est utilisé.
- **Défis alternatifs** : Si un défi n'est pas accessible à tous, nous proposons un défi alternatif pour garantir une équité maximale.
- **Sécurité renforcée** : Chaque défi est conçu individuellement pour protéger contre les attaques de bots, y compris ceux utilisant des IA ou des fermes à clics.

## Défis disponibles

Voici les défis actuellement proposés par **GéoCaptcha** :

1. **Défi Kingpin** : Un défi qui demande à l'utilisateur de reconstituer une carte. Différents fonds de carte sont utilisés (cartes topographiques, vues aériennes, etc.), avec un focus sur les localités françaises. Le défi teste la capacité à s'orienter avec des cartes variées, rendant la tâche difficile pour les bots.

2. **Défi Accessible** : Ce défi est pensé pour être plus inclusif, avec des questions simples et accessibles à un large public. Si un utilisateur ne peut pas accomplir un défi, il peut choisir cette option alternative, qui garantit une bonne accessibilité tout en assurant une protection contre les bots.

D'autres défis sont en cours de développement pour étendre la variété et l'efficacité de notre système.

Nous travaillons notamment sur de nouveaux défis capables de détecter et contrer les bots équipés d'IA avancée ou de fermes à clics. Pour plus d'informations sur notre feuille de route, consultez notre fichier [RoadMap.md](./ROADMAP.md).

## Utilisation

Consultez la page [démo](https://geocaptcha.ign.fr/api/v1/) pour avoir des exemples d'utilisation. Vous y trouverez notamment des tutoriels d'intégration du CAPTCHA côté client et back-end.

Vous pouvez également consulter la documentation [Guide_utilisateur.md](./doc/user-guide.md) pour plus de détails sur l'intégration de GéoCaptcha dans vos projets.

Pour une intégration directe par HTTP, consultez le [guide de l'API CHALLENGE](./doc/challenge-api.md).

Une documentation [swagger](https://geocaptcha.ign.fr/api/v1/api-doc) de l'API est disponible. 

Un bundle pour faciliter l'intégration du GéoCaptcha dans vos projets **Symfony** est disponible. Consultez la page suivante pour plus d'informations : [Bundle Symfony](https://github.com/IGNF/GeocaptchaBundle).


## Déploiement 

**Pré-requis**

- Installation d'une solution de conteneurisation compatible avec l'interface Docker
- Installation de Node.JS, dernière version LTS disponible
- Navigateur
- Terminal bash

**Déploiement local**

Pour déployer en local référez-vous à la documentation [**Docker**](./doc/deploy-docker.md).

**Déploiement en cluster**

Pour déployer une instance sur un cluster kubernetes une documentation est en cours.



## Technologies Utilisées

Le projet est codé en JavaScript natif afin de faciliter son intégration dans un maximum d'architectures.  

Des bundles sont en cours de développement pour une intégration simplifiée avec certains frameworks. Vous pouvez consulter la [RoadMap](./ROADMAP.md).


## Contribuer

GéoCaptcha est un projet collaboratif. Si vous souhaitez suggérer des améliorations ou des modifications, nous vous invitons à consulter notre [guide de contribution](./CONTRIBUTING.md).

Vous pouvez également ouvrir une issue sur le projet et y indiquer l'amélioration souhaitée ou reporter un bug. Merci de vérifier au préalable la roadmap et les issues existantes afin d'éviter un doublon.

## Licence

Ce projet est sous licence MIT. Cela signifie que vous êtes libre de l'utiliser, de le modifier et de le distribuer, à condition que vous incluiez une copie de la licence MIT avec toute copie ou distribution du logiciel.

Voici un résumé des termes de la licence :
- **Utilisation libre** : Vous pouvez utiliser ce projet à toutes fins, y compris commerciales.
- **Modification autorisée** : Vous pouvez modifier le projet comme bon vous semble.
- **Distribution** : Vous pouvez redistribuer ce projet, modifié ou non, à condition d'inclure une copie de la licence MIT.
- **Limite de responsabilité** : Le projet est fourni "tel quel", sans garantie d'aucune sorte. Les auteurs ne peuvent être tenus responsables de tout dommage ou problème lié à l'utilisation du projet.

Pour plus de détails, consultez le fichier [LICENSE](./LICENSE).

## Contact

Si vous avez des questions, des suggestions ou des problèmes avec le projet, n'hésitez pas à nous contacter. Nous serons ravis de vous aider ou de discuter de vos idées.

- **GitHub Issues** : Pour signaler un bug ou demander une nouvelle fonctionnalité, vous pouvez ouvrir une issue sur notre dépôt GitHub : [Issues](https://github.com/votre-projet/issues)
- **Site Web** : Vous pouvez également visiter notre [site démo](https://geocaptcha.ign.fr/api/v1/) pour en savoir plus ou tester le projet en direct.
