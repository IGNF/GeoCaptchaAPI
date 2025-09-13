# Test manuels

Objectif de cette note :
- exécuter une série de commandes de base sur l'API captcha pour vérifier son comportement dans un workflow "standard"
- Bonus : mieux comprendre le cycle de vie d'un challenge et comprendre les champs de la collection sessions dans Mongo pour les développeurs

## L'essentiel, la séquence d'actions à réaliser :

1. créer une application cliente (/admin/cuser) pour récupérer des credentials nécessaires pour la phase de validation du challenge
2. demander un challenge en déclarant l'application cliente (/) pour tester un Kingpin
3. demander le sprite pour tenter de résoudre le challenge (/{id})
4. vérifier que le challenge est correctement initié (/{id}/validation) pour vérifier qu'un document a été correctement ajouté dans la collection Sessions de la BDD
5. envoyer la bonne réponse attendue pour le challenge (/{id}/attempt) pour vérifier que la bonne réponse est acceptée (les cas d'échec sont testés dans les tests automatiques)
6. vérifier que la réponse est correcte (/{id}/validation) pour vérifier que le document a été correctement mis à jour dans la BDD
7. proposer à nouveau la bonne réponse (/{id}/attempt) pour vérifier qu'un unique /attempt est autorisé pour un challenge

NB 1 : dans la suite de la notice, pensez à adapter les credentials, URL et paramètres à votre installation de test


## Créer une application cliente

NB : cette phase est optionnelle, vous pouvez utiliser un compte d'application existant si vous ne voulez pas tester la création et la suppression d'un cuser

```bash
curl -X 'POST' \
  -w "\nSTATUS: %{http_code}\n" \
  'http://localhost:3000/api/v1/admin/cuser' \
  -H 'accept: application/json' \
  -H 'x-api-key: YW16ZWFsdXZhenVvdmhhbXZoYW11dmhhZXBydXZoYWVwdmhhb211aAo=' \
  -H 'x-app-id: admin' \
  -H 'Content-Type: application/json' \
  -d '{
  "appId": "AppNet",
  "email": "support@app.net",
  "referer": ["https://app.net/", "https://app.com"],
  "role": "private"
}'
```

``̀`
{
  "msg": "creating user",
  "cuser": {
    "appId": "AppNet",
    "apiKey": "ZPm-VINsZ40zRjULu4Q9R0pbgqY8vdvqQVu35RO5mTbYEZhNq5aRkcN9Aj9virdXW4Ublal8V9q1a4or334k7A",
    "role": "private",
    "referer": "https://app.net/",
    "email": "support@app.net",
    "_id": "68a1f0305a4d211d1388c5a1",
    "createdAt": "2025-08-17T15:07:28.061Z",
    "updatedAt": "2025-08-17T15:07:28.061Z",
    "__v": 0
  }
}
STATUS: 201
``̀ 

Vérifier les informations renvoyées par l'API dans le JSON :

champ | valeur attendue
----- | -----
msg | creating user
appId | AppNet
email | support@app.net
referer | https://app.net/
role | private
createdAt | horodatage de la requête à 500 ms près
apiKey | mot de passe du client


## Demander un challenge au nom de cette application

```bash
curl -X 'GET' \
  -w "\nSTATUS: %{http_code}\n" \
  'http://localhost:3000/api/v1/challenge?type=kingpin' \
  -H 'accept: application/json' \
  -H 'referer: https://app.net/'
```

CLEALPHANUMERIQUEENTRE64ET256CARACTERESCLEALPHANUMERIQUEENTRE64ET256CARACTERES

```JSON
{
  "challengeId":"eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..HZ8_WL_5sE-BQ6P_P7zf6Q.o3yPnz_gOEm3eXPvP0w9YWwLne6pXIy2-Mn9JGZ_xVTF0wYzrUfown3NhU8b-eybLeceK6Vecz8BsntD3MtHXyaiuwHoEflCqzomRuToN0pxaE1bzS1DdNIJWqIlUQTglJvGac5nY7-7pD8pzZXG7Q.HbUBU5jwOyTR8jd8BBZQsN7LrTdGYEGcavgscw5aug4"
}
STATUS: 200
```

Vérifier que la requête renvoit un challengeId qui est un JWT chiffré (aka JWE)

Récupérer l'entête du JWE (seule partie non chiffrée, partie avant les ..)

```bash
echo 'eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0' | base64 -d
```

{
  "alg":"dir",
  "enc":"A256CBC-HS512"
}

L'encodage est A256CBC-HS512 avec la clef qui correspond à la variable d'environnement JWT_SECRET_KEY 

```node
node test/utils/decode_jwe.js ${JWT_SECRET_KEY} eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..HZ8_WL_5sE-BQ6P_P7zf6Q.o3yPnz_gOEm3eXPvP0w9YWwLne6pXIy2-Mn9JGZ_xVTF0wYzrUfown3NhU8b-eybLeceK6Vecz8BsntD3MtHXyaiuwHoEflCqzomRuToN0pxaE1bzS1DdNIJWqIlUQTglJvGac5nY7-7pD8pzZXG7Q.HbUBU5jwOyTR8jd8BBZQsN7LrTdGYEGcavgscw5aug4
```

```
...
  payload: {
    time: '2025-08-17T15:10:24.465Z',
    type: 'challenge',
    session: '68a1f0e05a4d211d1388c5a4',
    exp: 1755447024
  }
...
```

Vérifier les champs :

variable | valeur
----- | -----
time | horodatage de la requête curl à quelques centièmes de secode prêt
type | challenge
session | id mongo DB d'un document dans la collection des sessions
exp | epoch donnant la fin de vie du Token (horodatage + ${TOKEN_LIFETIME} )

vérifier exp :

```bash
date -d @1755447024
```

```
Sun Aug 17 18:10:24 CEST 2025
```

NB : la durée de vie du Token est d'une heure


## Faire une demande de validation sur ce challenge

```bash
curl -X 'GET' \
  -w "\nSTATUS: %{http_code}\n" \
  'http://localhost:3000/api/v1/challenge/eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..HZ8_WL_5sE-BQ6P_P7zf6Q.o3yPnz_gOEm3eXPvP0w9YWwLne6pXIy2-Mn9JGZ_xVTF0wYzrUfown3NhU8b-eybLeceK6Vecz8BsntD3MtHXyaiuwHoEflCqzomRuToN0pxaE1bzS1DdNIJWqIlUQTglJvGac5nY7-7pD8pzZXG7Q.HbUBU5jwOyTR8jd8BBZQsN7LrTdGYEGcavgscw5aug4/validation' \
  -H 'accept: application/json' \
  -H 'x-api-key: ZPm-VINsZ40zRjULu4Q9R0pbgqY8vdvqQVu35RO5mTbYEZhNq5aRkcN9Aj9virdXW4Ublal8V9q1a4or334k7A' \
  -H 'x-app-id: AppNet'
```

```JSON
{
  "result":false,
  "msg":
  {
    "type":"kingpin",
    "ip":"::1",
    "success":false,
    "attempts":0,
    "available":true,
    "begin":"2025-08-17T15:10:24.465Z",
    "end":null,
    "referer":"app.net"
  }
}
STATUS: 200
```

champ | valeur | commentaire
----- | ----- | -----
type | kingpin | nature du challenge
ip | ::1 | ip source de la requête
success | false | ce challenge n'a pas été réussi
attempts | 0 | aucune tentative de résolution n'a été tentée
available | true | le challenge peut encore être réussi
begin | 2025-08-17T15:10:24.465Z | horodatage de création du challenge
end | null | horodatage de la fin du challenge (en cas de réussite ou d'échec), null car aucune tentative n'a eu lieu
referer | app.net | hostname:[port] extrait du referer déclaré dans la requête 


## transformons l'angle en une réponse

Dans les LOG de l'API, allons chercher l'angle : nous trouvons 73 ;-)

```bash
$ node test/utils/json_to_base64.js  73
```bash

`̀``
JSON : {"angle":73,"h":""}
Base64 : eyJhbmdsZSI6NzMsImgiOiIifQ==
```

## proposons une réponse

```bash
curl -X 'GET' \
  -w "\nSTATUS: %{http_code}\n" \
  'http://localhost:3000/api/v1/challenge/eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..HZ8_WL_5sE-BQ6P_P7zf6Q.o3yPnz_gOEm3eXPvP0w9YWwLne6pXIy2-Mn9JGZ_xVTF0wYzrUfown3NhU8b-eybLeceK6Vecz8BsntD3MtHXyaiuwHoEflCqzomRuToN0pxaE1bzS1DdNIJWqIlUQTglJvGac5nY7-7pD8pzZXG7Q.HbUBU5jwOyTR8jd8BBZQsN7LrTdGYEGcavgscw5aug4/attempt?value=eyJhbmdsZSI6NzMsImgiOiIifQ==' \
  -H 'accept: application/json' \
  -H 'referer: https://app.net/'
```

```JSON
{
  "result":true,
  "msg":"is human"
}
STATUS: 200
``` 

la réponse est validée, nous avions la bonne réponse !


## Faire une seconde demande de validation sur ce challenge

```bash
curl -X 'GET' \
  -w "\nSTATUS: %{http_code}\n" \
  'http://localhost:3000/api/v1/challenge/eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..HZ8_WL_5sE-BQ6P_P7zf6Q.o3yPnz_gOEm3eXPvP0w9YWwLne6pXIy2-Mn9JGZ_xVTF0wYzrUfown3NhU8b-eybLeceK6Vecz8BsntD3MtHXyaiuwHoEflCqzomRuToN0pxaE1bzS1DdNIJWqIlUQTglJvGac5nY7-7pD8pzZXG7Q.HbUBU5jwOyTR8jd8BBZQsN7LrTdGYEGcavgscw5aug4/validation' \
  -H 'accept: application/json' \
  -H 'x-api-key: ZPm-VINsZ40zRjULu4Q9R0pbgqY8vdvqQVu35RO5mTbYEZhNq5aRkcN9Aj9virdXW4Ublal8V9q1a4or334k7A' \
  -H 'x-app-id: AppNet'
```bash

```JSON
{
  "result":true,
  "msg":
  {
    "type":"kingpin",
    "ip":"::1",
    "success":true,
    "attempts":1,
    "available":false,
    "begin":"2025-08-17T15:10:24.465Z",
    "end":"2025-08-17T15:16:54.582Z",
    "referer":"app.net"
  }
}
STATUS: 200
```

Les champs suivants ont été modifiés :

champ | valeur | commentaire
----- | ----- | -----
success | true | ce challenge a été réussi
attempts | 1 | 1 tentative de résolution
available | false | le challenge ne peut plus être tenté
end | 2025-08-17T15:16:54.582Z | horodatage de la fin du challenge


## Proposons à nouveau une réponse à ce challenge

```bash
curl -X 'GET' \
  -w "\nSTATUS: %{http_code}\n" \
  'http://localhost:3000/api/v1/challenge/eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..HZ8_WL_5sE-BQ6P_P7zf6Q.o3yPnz_gOEm3eXPvP0w9YWwLne6pXIy2-Mn9JGZ_xVTF0wYzrUfown3NhU8b-eybLeceK6Vecz8BsntD3MtHXyaiuwHoEflCqzomRuToN0pxaE1bzS1DdNIJWqIlUQTglJvGac5nY7-7pD8pzZXG7Q.HbUBU5jwOyTR8jd8BBZQsN7LrTdGYEGcavgscw5aug4/attempt?value=eyJhbmdsZSI6NzMsImgiOiIifQ==' \
  -H 'accept: application/json' \
  -H 'referer: https://app.net/'
```

```JSON
{
  "result":false,
  "msg":"too much attempts"
}
STATUS: 200
```

A partir de maintenant, toutes les réponses à une tentative se soldera par cette réponse : too much attempds...


## Supprimer l'application cliente

NB : cette phase est à exécuter si vous avez décider de créer votre propre application cliente pour la durée de ce test

```bash
curl -X 'DELETE' \
  -w "\nSTATUS: %{http_code}\n" \
  'http://localhost:3000/api/v1/admin/cuser/AppNet' \
  -H 'accept: application/json' \
  -H 'x-api-key: YW16ZWFsdXZhenVvdmhhbXZoYW11dmhhZXBydXZoYWVwdmhhb211aAo=' \
  -H 'x-app-id: admin'
```

``̀`

STATUS: 204
``̀ 

la requête ne retourne que le code 204, aucune information complémentaire n'est incluse