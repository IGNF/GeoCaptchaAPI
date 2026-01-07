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

Vous pouvez suivre l'avancement de la création du jeu test avec cette commande :

```bash
docker compose logs -f data-injection
```

Une fois la création du jeu test terminé, vous pouvez récupérer les informations de l'utilisateur de test de l'api créé  dans un fichier `credentials.json`:

```bash
docker compose cp  data-injection:/tmp/credentials.json .
```

Par la suite, pour arrêter la Stack :

 ```bash
docker compose down
 ```

Puis pour la relancer :

```bash
docker compose up -d
 ```

Lorsque la stack tourne, vous pouvez visualiser les logs de l'ensemble des conteneurs avec cette commande :

```bash
docker compose logs -f
 ```

Si vous rencontrez des erreurs lors de la génération de la stack, il faudra peut-être adapter la configuration à votre environnement (Proxy d'entreprise , etc...) .
Pour cela, créez un fichier '.env', puis adaptez son contenu en fonction de vos besoins en y ajoutant les variables d'environnement que vous voulez modifier.
La description de l'ensemble des variables d'environnements utilisées et disponible ici : <developpeur/Configuration.md> , par exemple :

```bash

LOG_LEVEL=error

```

Par défaut, l'API est exposée sur le port 3000, vous pouvez donc accéder à la page de test depuis votre navigateur : <http://127.0.0.1:3000/api/v1/>, et tester le Geocaptcha à partir du jeu test.

En cas de problème ou tout simplement pour faire du ménage, il est possible de détruire la stack. Par défaut les volumes minio et mongodb seront sauvegardés.

```bash
docker compose down
```

Si vous voulez repartir de zéro et également détruire les données minio et mongodb :

```bash
docker compose down -v
```

## Travailler sur l'API Géocapcha

Pour pouvoir travailler sur le code de l'API afin d'y apporter des modifications, il faut modifier légèrement la stack docker pour continuer d'utiliser les dépendances (minio / mongodb)

Le première étape est donc de dé-commenter les expositions de ports des services mongo et minio dans le fichier `compose.yaml`, par exemple pour minio, dé-commentez les lignes 58 à 60.

```yaml
55    ...
56    environment:
57      << : [*env-global, *env-minio]
58    # ports:
59    #   - 9000:9000
60    #   - 9001:9001
61    volumes:
62    ...
```

Faites de même pour le service mongo, puis relancer la stack.

```bash
docker compose up -d
 ```

Les services minio et mongo sont maintenant accessibles via votre host : <http://127.0.0.1:9000> <http://127.0.0.1:27027>, ainsi que le dashboard d'administration de minio : <http://127.0.0.1:9001>, les accès sont ceux définis par les variables d'environnement du `compose.yaml` ou éventuellement du `.env` si vous les avez surchargées.

Il faut ensuite arrêter le service API qui tourne dans le stack

```bash
docker compose stop api
```

Placez vous ensuite  à la racine du dépôt, il faut définir les variables d'environnement nécessaires à la partie développement de l'API.
Si vous avez déjà surchargé des variables d'environnement pour la stack Docker via le fichier `.env`, il faut les répercuter au niveau de la racine, pour cela, on peut réaliser un lien symbolique afin d'éviter de dupliquer ce fichier :

```bash
ln -s ./developpement/.env .env
```

Si vous n'aviez pas surchargé ce fichier, Créez un nouveau fichier `.env` 👍
Dans ce fichier `.env` il faut maintenant indiquer que les services dépendances sont disponible sur votre hôte, et indiquer à minima toutes les variables non facultatives afin de correspondre à celle déclarées dans le fichier `compose.yaml`, et éventuellement celles que vous avez modifiées dans le `compose.yaml`, comme par exemple ce qui serait spécifique à votre environnement (ce qui touche au PROXY particulièrement).

```bash
# Mongodb
MDB_DATABASE_SERVER=127.0.0.1
MDB_DATABASE_NAME=geocaptcha
MDB_DATABASE_PASSWORD=pAssw0rd
MDB_CLUSTER_CONNECTION=false
# S3
S3_ENDPOINT=127.0.0.1
S3_PORT=9000
S3_USESSL=false
S3_TILES_KEY_ID=***** # à récupérer dans development/.env.garage
S3_TILES_KEY_SECRET=***** # à récupérer dans development/.env.garage
# API
LOG_LEVEL=debug
NODE_ENV=development
JWT_SECRET_KEY=CLEALPHANUMERIQUEENTRE64ET256CARACTERESCLEALPHANUMERIQUEENTRE64ET256CARACTERES
# STATICS
API_ENDPOINT=http://127.0.0.1:3000/api/v1
```
NB : vous pouvez copier / coller le contenu du fichier env.default puis peupler les variables avec les bons secrets.

Pour lancer l'API **Geocaptcha** en mode développement, il faut :

- se placer à la racine du dépôt
- un environnement node fonctionnel avec la dernière version LTS de Node.js (un exemple est donné avec le gestionnaire nvm : https://github.com/nvm-sh/nvm)
- installer les paquets (npm)
- construire la partie statique de l'application
- s'assurer que le conteneur "API" est bien stoppé ! (`docker compose stop api`)
- lancer l'instance API

```bash
## BUILD phase

curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.2/install.sh | bash # This downloads nvm

export NVM_DIR="$([ -z "${XDG_CONFIG_HOME-}" ] && printf %s "${HOME}/.nvm" || printf %s "${XDG_CONFIG_HOME}/nvm")"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh" # This loads nvm

nvm install --lts # This installs Node.js last LTS version

npm install # This installs dependencies

## RUN phase

npm run ui-build # This builds static part of Géocaptcha

npm run api-dev # This runs Géocpatcha API  
```

Utilisez ensuite l'API Géocaptcha pour interagir avec les jeux tests <http://127.0.0.1:3000/api/v1/api-doc/>, et vos développements.

## Construire l'image docker en local

Pour construire l'image à partir des sources, utiliser la commande suivante à partir de la racine du dépôt, elle construit une image nommée **geocaptcha:local**:

```bash
docker build --tag geocaptcha:local .
```

Vous pouvez ensuite adapter le `compose.yaml` pour utiliser cette image dans les sections *api* et *data-injection*.

**NB :** Toutes les variables d'environnement sont listées dans le fichier [configuration](./configuration.md).

## Mode de production

L'api est prévue pour être séparée par rôle en mode de production. Pour cela, préciser le rôle de chaque conteneur/pod grâce à la variable d'environnement **CONTENEUR_MODE** qui permet de n'activer que les routes nécessaires dans chaque mode :

- **admin** : les routes `/admin/*` sont activée , mais pas les routes `/challenge/*` ni les routes `/api-doc/`
- **api**   : seules les routes `/challenge/*` ainsi que les librairies  sont activées
- **doc**   : seule la route de documentation swagger est activé
- **both**  : par défaut, toutes les routes sont activées
