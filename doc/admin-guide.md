# Principe de fonctionnement d'un challenge

Objectif de cette note : mieux comprendre le cycle de vie d'un challenge et comprendre les champs de la collection sessions dans Mongo


## (optionnel) Créer une application cliente

```bash
curl -X 'POST' \
  'http://localhost:3000/api/v1/admin/cuser' \
  -H 'accept: application/json' \
  -H 'x-api-key: YW16ZWFsdXZhenVvdmhhbXZoYW11dmhhZXBydXZoYWVwdmhhb211aAo=' \
  -H 'x-app-id: admin' \
  -H 'Content-Type: application/json' \
  -d '{
  "appId": "AppNet",
  "email": "support@app.net",
  "referer": "https://app.net/",
  "role": "private"
}'
```

``̀`JSON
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
``̀ 


## Demander un challenge au nom de cette application

```bash
curl -X 'GET' \
  'http://localhost:3000/api/v1/challenge?type=kingpin' \
  -H 'accept: application/json' \
  -H 'referer: https://app.net/'
```

```JSON
{
  "challengeId":"eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..HZ8_WL_5sE-BQ6P_P7zf6Q.o3yPnz_gOEm3eXPvP0w9YWwLne6pXIy2-Mn9JGZ_xVTF0wYzrUfown3NhU8b-eybLeceK6Vecz8BsntD3MtHXyaiuwHoEflCqzomRuToN0pxaE1bzS1DdNIJWqIlUQTglJvGac5nY7-7pD8pzZXG7Q.HbUBU5jwOyTR8jd8BBZQsN7LrTdGYEGcavgscw5aug4"
}
```


## Faire une demande de validation sur ce challenge

```bash
curl -X 'GET' \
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

Dans les LOG de l'API, allons chercher l'angle : 73 ;-)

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
  'http://localhost:3000/api/v1/challenge/eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..HZ8_WL_5sE-BQ6P_P7zf6Q.o3yPnz_gOEm3eXPvP0w9YWwLne6pXIy2-Mn9JGZ_xVTF0wYzrUfown3NhU8b-eybLeceK6Vecz8BsntD3MtHXyaiuwHoEflCqzomRuToN0pxaE1bzS1DdNIJWqIlUQTglJvGac5nY7-7pD8pzZXG7Q.HbUBU5jwOyTR8jd8BBZQsN7LrTdGYEGcavgscw5aug4/attempt?value=eyJhbmdsZSI6NzMsImgiOiIifQ==' \
  -H 'accept: application/json' \
  -H 'referer: https://app.net/'
```

```JSON
{
  "result":true,
  "msg":"is human"
}
``` 

la réponse est validée, nous avions la bonne réponse !


## Faire une seconde demande de validation sur ce challenge

```bash
curl -X 'GET' \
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
```

champ | valeur | commentaire
----- | ----- | -----
success | true | ce challenge a été réussi
attempts | 1 | 1 tentative de résolution
available | false | le challenge ne peut plus être tenté
end | 2025-08-17T15:16:54.582Z | horodatage de la fin du challenge


## Proposons à nouveau une réponse à ce challenge

```bash
curl -X 'GET' \
  'http://localhost:3000/api/v1/challenge/eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..HZ8_WL_5sE-BQ6P_P7zf6Q.o3yPnz_gOEm3eXPvP0w9YWwLne6pXIy2-Mn9JGZ_xVTF0wYzrUfown3NhU8b-eybLeceK6Vecz8BsntD3MtHXyaiuwHoEflCqzomRuToN0pxaE1bzS1DdNIJWqIlUQTglJvGac5nY7-7pD8pzZXG7Q.HbUBU5jwOyTR8jd8BBZQsN7LrTdGYEGcavgscw5aug4/attempt?value=eyJhbmdsZSI6NzMsImgiOiIifQ==' \
  -H 'accept: application/json' \
  -H 'referer: https://app.net/'
```

```JSON
{
  "result":false,
  "msg":"too much attempts"
}
```

A partir de maintenant, toutes les réponses à une tentative se soldera par cette réponse : too much attempds...