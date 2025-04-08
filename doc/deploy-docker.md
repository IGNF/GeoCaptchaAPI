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

En cas de problème ou tout simplement pour faire du ménage, il est possible de détruire la stack. Par défaut les volumes minio et mongodb seront sauvegardés.
Cette commande va supprimer la stack et tous les volumes non utilisés ou non nommés (Attention, y compris de vos autres stack !! )

```bash
docker compose down && docker volume prune
```

Si vous voulez repartir de zéro et également détruire les données minio et mongodb :

```bash
docker volume rm developpement_geocaptcha-minio developpement_geocaptcha-mongo`
```

## Travailler sur l'API Géocapcha

Pour pouvoir travailler sur le code de l'API afin d'y apporter des modifications, il faut modifier légèrement la stack docker pour continuer d'utiliser les dépendances (minio / mongodb)

Le première étape est donc de dé-commenter les expositions de ports des services mongo et minio dans le fichier `docker-compose.yaml`, par exemple pour minio, dé-commentez les lignes 45 à 47.

```yaml
42    ...
43    environment:
44      << : [*env-global, *env-minio]
45    # ports:
46    #   - 9000:9000
47    #   - 9001:9001
48    volumes:
49    ...
```

Faites de même pour le service mongo, puis relancer la stack.

```bash
docker compose up -d
 ```

Les services minio et mongo sont maintenant accessibles via votre host : <http://127.0.0.1:9000> <http://127.0.0.1:27027>, ainsi que le dashboard d'administration de minion : <http://127.0.0.1:9001>, les accès sont ceux définis par les variables d'environnement du `docker-compose.yaml` ou éventuellement du `.env` si vous les avez surchargées.

Il faut ensuite arrêter le service API qui tourne dans le stack 

```bash
docker compose stop api
```

Placez vous ensuite  à la racine du dépôt , il faut définir les variables d'environnement nécessaires à la partie développement de l'API.
Si vous avez déjà surchargé des variables d'environnement pour la stack Docker via le fichier .env, il faut les répercuter au niveau de la racine, pour cela, on peut réaliser un lien symbolique afin d'éviter de dupliquer ce fichier :

```bash
ln -s ./developpement/.env .env
```

Si vous n'aviez pas surchargé ce fichier, utilisez le fichier défaut 👍

```bash
cp ./developpement/env.default .env
```

Dans ce fichier `.env` il faut maintenant indiquer que les services dépendances sont disponible sur votre hôte, remplacez donc les valeur suivantes : 

```bash
...
NODE_ENV=dev
...
S3_ENDPOINT=127.0.0.1
...
MDB_DATABASE_SERVER=127.0.0.1
...
```

Le reste est normalement inchangé si ce n'est le cas des variables d'environnement spécifique à votre environnement (ce qui touche au PROXY particulièrement).

Pour lancer l'API Geocaptcha en mode développement, il faut avant tout un environnement node fonctionnel avec une version <> minimal de node.js.

( TODO: détailler environnement nodejs avec 'n' )

```bash
npm install

npm run api-dev

```

Utilisez ensuite l'API Géocaptcha pour interagir avec les jeux tests <http://127.0.0.7:3000/api/v1/api-doc/>, et vos développements.

## Construire l'image docker en local

Pour construire l'image à partir des sources, utiliser la commande suivante à partir de la racine du dépôt:

```bash
docker build --tag geocaptcha:local .
```

Vous pouvez ensuite adapter le docker-compose.yaml pour utiliser cette image (api et data-injection).


**NB :** Toutes les variables d'environnement sont listées dans le fichier [configuration](./configuration.md).
