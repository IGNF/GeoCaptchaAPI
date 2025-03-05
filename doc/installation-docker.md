# Tester l'application en local

Un docker-compose initialise tous les conteneurs nécessaires et peuple la base de données et le stockage S3 avec le jeu test initial.
Le compose est configuré pour fonctionner sur le réseau interne IGN (utilisation du proxy), à adapter en cas d'utilisation sur un autre environnement.

Le dépôt github hébergeant le code le l'API étant privé, les images ne sont pas encore disponible publiquement sur le registry <ghcr.io> , pour pouvoir utiliser les images geocaptcha, il faut se connecter au préalable au registry github avec un **P**ersonal**A**ccess**T**oken github , méthode [ici](https://docs.github.com/fr/packages/working-with-a-github-packages-registry/working-with-the-container-registry).

## Configuration de docker

À partir du dossier `developpement`, utilisez cette commande pour lancer la stack en générant le jeu de donnée initial :

=> *Attention, la commande `docker-compose` est différente (ancienne version indépendante) et ne fonctionnera pas*.

```bash
 INITIAL_DATA=true docker compose up -d
```

Par la suite, pour arrêter la Stack :

 ```bash
docker compose down
 ```

Puis pour la relancer :

```bash
docker compose up -d
 ```

Lorsque la stack tourne, vous pouvez visualiser les logs avec cette commande :

```bash
docker compose logs -f
 ```

Si vous rencontrez des erreurs lors de la génération de la stack, il faudra peut-être adapter la configuration à votre environnement (PRoxy d'entreprise , etc...) .
Pour cela, renommez le fichier `env.default` du dossier `developpement` en '.env', puis adaptez son contenu en fonction de vos besoins.
La description de l'ensemble des variables d'environnements utilisées et disponible ici : <developpeur/Configuration.md>

Par défaut, l'API est exposée sur le port 3000, vous pouvez donc accéder à la page de test depuis votre navigateur : <http://127.0.0.1:3000/api/v1/>, et tester le Geocaptcha à partir du jeu test.

Si vous voulez accéder à une brique interne, il faut utiliser les IP du réseau geocaptcha. La commande suivante permet de trouver ces IP, ici **192.168.200.2** pour **minio** :

```bash
docker network inspect developpement_geocaptcha-dev
```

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
Vous trouverez les identifiants nécessaires dans les variables d'environnement au sein même du fichier **docker-compose.yaml**.

En cas de problème ou tout simplement pour faire du ménage, il est possible de détruire la stack. Par défaut les volumes minio et mongodb seront sauvegardés.
Cette commande va supprimer la stack et tous les volumes non utilisés ou non nommés (Attention, y compris de vos autres stack !! )

```bash
docker compose down && docker volume prune
```

Si vous voulez repartir de zéro et également détruire les données minio et mongodb :

```bash
docker volume rm developpement_geocaptcha-minio developpement_geocaptcha-mongo`
```

## Construire l'image docker en local

Pour construire l'image à partir des sources, utiliser la commande suivante:

```bash
docker build --tag geocaptcha:local .
```

Vous pouvez ensuite adapter le docker-compose.yaml pour utiliser cette image (api et data-injection).
