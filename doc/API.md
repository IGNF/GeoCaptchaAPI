# Utilisation de l'API GeoCaptcha

Les exemples sont donnés sur l'env. de dév. disponibles après avoir exécuter la procédure suivantes : [procédure installation env. dév.](../dev/DEV.md)

## description OpenAPI

accessible à l'URL suivante : http://127.0.0.1:3000/api/v1/api-doc


## Etat du service

**requête:**
```
$ curl -X 'GET' \
  'http://localhost:3000/api/v1/health' \
  -H 'accept: application/json'
```

**réponse:**

code HTTP : 200

body :
```
{
  "health": "OK",
  "db": "OK",
  "objects": "OK"
}
```

à noter:
- health => indique que l'API répond sur le port (3000 par défaut)
- db => connexion réussie au service Mongo
- objects => connexion réussie au service S3

## Appels à effecter pour le client JS

### Lancer un challenge

**requête:**
```
$ curl -X 'GET' \
  'http://localhost:3000/api/v1/challenges?type=kingpin' \
  -H 'accept: application/json'
```

**réponse:**

code HTTP : 200

body :
```
{
  "token": "eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..i6F1novce3H9w2nV4ixcoQ.l8czdqydqp0HzRL2lkjR-ioHM92KTeVpcyfRtDcQnc1I7KKEeRGX8nrC2ZlKdnm7iHdSKqljUFSAjJpMkqPnpnDDED86Ow9HQnsLbPYsmBFDVFWB95HD0bef-rXZQdLrdd7tOqP-qlpDZ5rbuyg_xQ.1LZIRjr680qCc6rRUjHML97jyLvmK1R-SQUBAgVWWaU"
}
```

à noter:
- le token est un JWT chiffré (algorithme: A256CBC-HS512)
- les champs du JWT sont:
  - time: horodatage de création du challenge
  - type: 'challenge' pour indiquer que c'est un JWT challenge (et pas d'authentification ou autre)
  - captcha: 'kingpin' ou 'puzzle' pour indiquer la nature du challenge
  - session: ObjectID du document session qui stocke les informations sur le challenge


### Récupérer les images du challenge

NB : dans le cas du challenge Kingpin, il n'y a qu'une image à récupérer, il s'agit d'un sprite qui inclut l'image de base et l'image tournée avec un angle choisi aléatoirement

**requête:**
```
$ curl -X 'GET' \
  'http://localhost:3000/api/v1/challenges/images/base?token=eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..i6F1novce3H9w2nV4ixcoQ.l8czdqydqp0HzRL2lkjR-ioHM92KTeVpcyfRtDcQnc1I7KKEeRGX8nrC2ZlKdnm7iHdSKqljUFSAjJpMkqPnpnDDED86Ow9HQnsLbPYsmBFDVFWB95HD0bef-rXZQdLrdd7tOqP-qlpDZ5rbuyg_xQ.1LZIRjr680qCc6rRUjHML97jyLvmK1R-SQUBAgVWWaU' \
  -H 'accept: image/png'
```

l'appel doit contenir:
- le Token
- le nom de l'image demandée dans le path: "base" dans l'exemple

**réponse:**

code HTTP : 200

body : image du challenge

headers :
```
 content-length: 185440
 content-type: image/png 
```

à noter:
- le token est celui récupéré lors de la requête GET /challenge
- l'image est intégrée par le client JS dans le captcha


## Tenter de répondre au challenge

**requête:**
```
curl -X 'GET' \
  'http://localhost:3000/api/v1/challenge/eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..-WVjDIm--gJOa9G4kZfYyg.e4Yo6t3HX0J6IrCbnhOG92CA1Oo2WsrHEHiNOMBAQFgqjn2U6h3BSJ5Ajaortu238wKGxKSNm8FwRj_zteA4sLasQhsIVIzzok-9CLuK6W77I8LZedWho9M8m5G34S8ja_Iy0lZExdSA164ovTky8g.7QUzXhDCm0akL6Ns9QPqPD7lSLqkBaKU3ETn-pzyYIs/attempt?value=eyJhbmdsZSI6MTIwLCJoIjoiIn0%3D' \
  -H 'accept: application/json'
```

l'appel doit contenir:
- le Token
- le champ value qui est la réponse encodée en base 64 : {"angle":120,"h":""}

**réponse:**

code HTTP : 200

body :
```
"is human"
```

à noter:
- le token est celui récupéré lors de la requête GET /challenge
- l'angle est le seul paramètre demander à l'utilisateur
- la réponse est :
  - "is human" en cas de réussite
  - "not human" en cas d'échec et renvoyé systématiquement en cas d'appels successifs


## Appels à lancer par le backend de l'application

Il s'agit pour l'application cliente de vérifier que le captcha a réellement été réussi par le client JS

**requête:**
```
curl -X 'GET' \
  'http://localhost:3000/api/v1/challenge/eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..-WVjDIm--gJOa9G4kZfYyg.e4Yo6t3HX0J6IrCbnhOG92CA1Oo2WsrHEHiNOMBAQFgqjn2U6h3BSJ5Ajaortu238wKGxKSNm8FwRj_zteA4sLasQhsIVIzzok-9CLuK6W77I8LZedWho9M8m5G34S8ja_Iy0lZExdSA164ovTky8g.7QUzXhDCm0akL6Ns9QPqPD7lSLqkBaKU3ETn-pzyYIs/validation' \
  -H 'accept: application/json' \
  -H 'x-api-key: aere' \
  -H 'x-app-id: aaef'
```

l'appel doit contenir:
- le Token
- le nom de l'application cliente (x-app-id)
- l'api-key secrète de l'application cliente


**réponse:**

code HTTP : 200

body :
```
{
  "success": true,
  "captcha": "kinpin",
  "ip": "123.123.123.123",
  "attempts": 1,
  "available": false,
  "begin": "2020-05-12T23:50:21.817Z",
  "end": "2020-05-12T23:53:12.543Z"
}
```

à noter:
- type remonte le type de captcha tenté par l'utilisateur
- l'IP est récupérée :
  - par le Middleware proxy-addr dans les headers si les variables REVERSE_PROXY=true et REVERSE_PROXY_ADDR=123.123.123.123 sont positionnées
  - ip connectée sinon
- success : est-ce que le challenge a été réussi par l'utilisateur (1 essai autorisé)
- attempts: le nombre de tentatives
- available : est-ce que ce challenge est viable ?
- begin: horodatage de création du challenge
- end: horodatage de la réponse

