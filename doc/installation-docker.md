# construire l'env. de travail pour les tests via docker


Un docker-compose initialise tous les conteneurs nécessaires et peuple la base de données et le stockage S3 avec le jeu test initial.
Le compose est configuré pour fonctionner sur le réseau interne IGN (utilisation du proxy), à adapter en cas d'utilisation sur un autre environnement.

Le dépôt github hébergeant le code le l'API étant privé, les images ne sont pas disponible publiquement sur le registry <ghcr.io> , pour pouvoir utiliser les images geocaptcha, il faut se connecter au préalable au registry github avec un **P**ersonal**A**ccess**T**oken github , méthode [ici](https://docs.github.com/fr/packages/working-with-a-github-packages-registry/working-with-the-container-registry).

## Configuration de docker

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


## Construire l'image docker en local

Pour construire l'image à partir des sources, utiliser la commande suivante:

``docker buildx build --build-arg 'API_STATIC_ENDPOINT=$API_STATIC_ENDPOINT' --build-arg 'API_ENDPOINT=$API_ENDPOINT' --build-arg 'API_BASE_URL=$API_BASE_URL' --tag <nom_de_l_image> .``

Pensez a modifier le nom de l'image afin de faciliter son utilisation.