# Utiliser l'API CHALLENGE

L'API CHALLENGE permet de créer, afficher, résoudre et valider un GéoCaptcha.

Les exemples utilisent l'URL de base suivante :

```text
https://127.0.0.1:3000
```

La documentation OpenAPI interactive est disponible à l'adresse `https://127.0.0.1:3000/api/v1/api-doc`.

## Flux d'intégration

1. Le navigateur demande un challenge.
2. Il récupère et affiche sa ressource (image WebP ou JSON).
3. Il envoie la réponse de l'utilisateur.
4. Le serveur de l'application vérifie le token avant d'exécuter l'action protégée.

Le token (`challengeId`) est lié au `Referer` et à l'adresse IP observés lors de sa création. Les trois premiers appels doivent donc être émis depuis le navigateur de l'utilisateur, avec le même `Referer`.

## 1. Créer un challenge

Appelez `GET /challenge` avec le type de challenge souhaité et l'en-tête HTTP `Referer`.

```bash
curl -H 'Referer: https://votre-site.fr/' \
  'https://127.0.0.1:3000/api/v1/api-doc/challenge?type=kingpin'
```

Réponse :

```json
{
  "challengeId": "eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..."
}
```

Conservez le `challengeId` reçu : il est requis pour toutes les étapes suivantes. Un type inconnu ou l'absence de `Referer` produit une réponse `400`.

Dans les exemples suivants, stockez sa valeur dans une variable shell :

```bash
CHALLENGE_ID='eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0...'
```

## 2. Récupérer la ressource

Appelez `GET /challenge/{challengeId}` avec le même en-tête `Referer`.

```bash
curl -H 'Referer: https://votre-site.fr/' \
  "https://127.0.0.1:3000/api/v1/api-doc/challenge/$CHALLENGE_ID" \
  --output challenge.webp
```

Le type de contenu indique la nature de la ressource :

- `image/webp` : image à afficher, notamment pour le challenge Kingpin.
- `application/json` : question ou données à afficher pour les challenges textuels.

## 3. Envoyer une tentative

Appelez `GET /challenge/{challengeId}/attempt`. La valeur du paramètre `value` doit être du JSON encodé en Base64. La forme exacte du JSON dépend du type de challenge et de son client d'affichage.

```bash
VALUE=$(printf '%s' '{"votreChamp":"votreReponse"}' | base64 -w 0)

curl -G -H 'Referer: https://votre-site.fr/' \
  --data-urlencode "value=$VALUE" \
  "https://127.0.0.1:3000/api/v1/api-doc/challenge/$CHALLENGE_ID/attempt"
```

Exemple de réponse :

```json
{
  "result": true,
  "msg": "is human"
}
```

Une tentative refusée répond tout de même `200`, avec `"result": false`. Les erreurs de format, de token ou de contexte (IP ou `Referer`) répondent `400`.

## 4. Valider le token côté serveur

Avant de traiter l'action protégée (création de compte, envoi de formulaire, etc.), le serveur de votre application appelle `GET /challenge/{challengeId}/validation` avec ses identifiants applicatifs.

```bash
curl \
  -H 'x-app-id: VOTRE_APP_ID' \
  -H 'x-api-key: VOTRE_CLE_API' \
  "https://127.0.0.1:3000/api/v1/api-doc/challenge/$CHALLENGE_ID/validation"
```

Exemple de réponse :

```json
{
  "result": true,
  "msg": {
    "success": true,
    "attempts": 1,
    "available": false
  }
}
```

N'autorisez l'action protégée que lorsque `result` vaut `true`. Cet appel utilise une clé applicative : ne l'exposez jamais dans le navigateur.

## Intégration Web recommandée

Pour le challenge Kingpin, le client JavaScript fourni gère l'affichage et ajoute automatiquement un champ `geocaptchaToken` au formulaire :

```html
<script src="https://geocaptcha.ign.fr/kingpin/lib.js"></script>

<form action="/inscription" method="post" id="form">
  <button data-geocaptcha="onSubmit">Valider</button>
</form>

<script>
  function onSubmit() {
    document.getElementById('form').submit();
  }
</script>
```

Le serveur récupère ensuite `geocaptchaToken` dans les données du formulaire et effectue la validation décrite ci-dessus.
