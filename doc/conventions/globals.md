# Gestion des variables globales et des entrées utilisateurs

## Variables globales

L'utilisation de variable globale est déconseillée.

Si cela s'avère nécessaire, il faut procéder comme suit :

### variables globales restreintes au scope de son fichier .js

- elles sont déclarées juste après les imports
- elles sont commentées
- elles sont définies au démarrage avec une valeur null (ou false pour les booléens) pour montrer qu'elles n'ont encore été initialisées
- elles passent par une fonction d'initialisation
- elles ne sont pas exportées...

### variables globales partagées sur tout le scope de l'application

- elles sont déclarées dans le fichier app.js (ou ailleurs, dasn un job par exemple ) grace aux fonctions de /src/utils/oneglobals.js
- elles sont figées avec l'appel à la fonction `freezeConfig()`

Importer le fichier /src/utils/oneglobals.js

```js
import oneglobals from '../utils/oneglobals.js';
```

Si la variable est disponible en environnement, importez la avec un appel à la fonction `setConfigFromEnv` en précisant son nom, son type, si elle est obligatoire et dans le cas contraire, sa valeur par défaut.
Elles passent par un validateur (validator.js) pour assurer leur formatage.

```js
oneglobals.setConfigFromEnv('S3_USESSL', 'boolean', 'optional', true);
```

Les types disponibles (extensibles) sont : 'endpoint','salt','port','boolean','alphanumeric','log_level','node_env','test_api','on_off','url','path','file_path_json','duration','encrypt','email','base64'

Pour ajouter une nouvelle variable, utilisez les validateurs basés sur validator.js

Si la variable est juste une variable globale, créez la avec un appel à la fonction `setConfigGlobals`.

```js
oneglobals.setConfigGlobals('ADMIN_ROLE', 'admin');
```

Pour utiliser une variable globale, il suffit de l'appeler avec la fonction `get`.

```js
let ssl_use = oneglobals.get('S3_USESSL');
```

## Entrées utilisateur

Lorsqu'il est demandé à l'utilisateur de rentrer des informations sous forme de paramètres dans headers, body, query et path, ces dernières doivent être nettoyées.

Le framework express-validator est utilisé pour ce travail de validation et de sanitisation.

Exemple d'intégration de paramètres (basé sur la route challenge) :

**Import des fonctions express-validator :**

```js
import { validationResult, checkSchema, matchedData } from 'express-validator';
```

**Définition du schéma des informations attendues :**

```js 
const getchallengeSchema = {
  type: {
    escape: true,
    notEmpty: {
      errorMessage: 'no challenge type',
    },
    isIn: { options: [['kingpin', 'quiz']] },
    errorMessage: 'error parsing type parameter',
  },
};
```

**Intégration du Middleware express-validator dans le traitement de la route ExpressJS :**

```js
challenge.get(
  '/',
  checkSchema(getchallengeSchema),
  async (req, res) => {
    onelogs.msg('info', { msg: "challenge.get" });
    const result = {};
    let status = 500;

    const validate = validationResult(req);

    if (!validate.isEmpty()) {
      onelogs.msg('error', validate.array());
      status = 400;
      result.msg = validate.array()[0].msg;
      res.status(status).send(result);
      return true;
    }

    const { type } = matchedData(req, { locations: ['query'] });
    onelogs.msg('debug', { msg: `requesting challenge type ${type}` });
```

- **checkSchema(getchallengeSchema)** : express-validator va appliquer le schéma aux informations introduites par l'utilisateur
- **const validate = validationResult(req)** : validationResult permet de récupérer les incohérences entre les données introduites et le schéma
- **if (!validate.isEmpty())** : en cas d'incohérence, ne pas continuer le traitement de la requête, renvoyer un code 400 et un LOG de type 'error' et un message à l'utilisateur (express-validator indique l'information mal formatée ou manquante)
- **const { type } = matchedData(req, { locations: ['query'] });** :  ne jamais utiliser directement l'objet req, récupérer les informations par la fonction matchedData en indiquant où doit se trouver l'information : locations prend les valeurs ['query'], ['body'], ['headers'] ou ['params'] (== path)
