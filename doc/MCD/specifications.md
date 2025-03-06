
**Collection: sessions**

champ | definition | type | défaut
----- | ----- | ----- | -----
captcha | challenge proposé pour la session | type captcha | NA
ip | IP cliente (IPv4 ou IPv6) | String | NA
success | captcha réussi par le client | Boolean | false
attempts | nombre de tentative | Number | 0
available | session en attente d'une réponse cliente | Boolean | true
begin | date de création de la session | Date | Date.now
end | date de réussite de la session | Date | null
referer | referer du client | String | NA
visited | Application est venue contrôlée la session | Boolean | false
challengeId | Token de session | String  | '' 


**Type: captcha**

champ | definition | type | défaut
----- | ----- | ----- | -----
captcha | type du captcha d'une session | enum: ['kingpin', 'quiz'] | NA
challenge | informations de construction du challenge à partir du captcha | type challenge | NA


**Type: challenge**

Enregistré comme un Schema.Types.Mixed dans Mongo, peut être un Kingpin ou un Quiz


**challenge kingpin**

champ | definition | type | défaut
----- | ----- | ----- | -----
name | nom du kingpin | String | NA
backendId | nom de l'image fond sur S3 | String | NA
frontendId | nom de l'image front sur S3 | String | NA
angle | angle de rotation à trouver | Number | NA


**challenge quiz**

champ | definition | type | défaut
----- | ----- | ----- | -----
question | question posée pour le challenge accessible | String | NA
response | réponse au challenge accessible | Number | NA


**Exemples**

- session basée sur un challenge quiz, réussie
```
{
  "captcha": {
    "type": "quiz",
    "challenge": {
      "question": "Quel nombre est après 76 ?",
      "response": 77
    }
  },
  "_id": "67a682567a65f37353ce8e34",
  "ip": "::ffff:127.0.0.1",
  "success": true,
  "attempts": 1,
  "available": true,
  "begin": "2025-02-07T21:59:50.198Z",
  "end": "2025-02-07T22:00:02.132Z",
  "referer": "127.0.0.1:3000",
  "visited": false,
  "challengeId": "eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..cdkiJd10JLJ4TYfqSn66aQ.4_s0CCHNPvvgo3qS4O-QD1tnYX-acBPVp0rFTQsSrkE55HB2YS5-dLjL-QTr1YAYpgMl4nsXvpqZDv7q9ROIYlsg540eOtqsjm_nyqJml9oYIkbFaKYi0NPThc6OaKLs3l7QDIv5nv3kqdYQMM9zAg.kCATehZ_Pznfn7ZZjQ7vc06E4LcX4egSTzkTi29ZsgQ",
  "createdAt": "2025-02-07T21:59:50.199Z",
  "updatedAt": "2025-02-07T22:00:02.136Z",
  "__v": 0
}
```

- session basée sur un challenge kingpin, échouée
```
{
  "captcha": {
    "type": "kingpin",
    "challenge": {
      "name": "17515-59000",
      "backendId": "17515-59000-backend.png",
      "frontendId": "17515-59000-frontend.png",
      "angle": 125
    }
  },
  "_id": "67a686927a65f37353ce8e52",
  "ip": "::ffff:127.0.0.1",
  "success": false,
  "attempts": 1,
  "available": true,
  "begin": "2025-02-07T22:17:54.399Z",
  "end": null,
  "referer": "127.0.0.1:3000",
  "visited": false,
  "challengeId": "eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..iMpigSvizjic_21C598HZw.m-SSKBTDoUFfiDuipeG_snLrjE6bHa3tXo16JmSWY3YM7hSrANAFLOPrOcUh8cmv2hO4jybbhasF0YaIfnXaBKHatY7Cd8IvO49hCNrK5P92upJ6c9FNsCgL9gn4z5L7tIOOB8McWaoxNkwUwM2ZBw.5nwq0Hv1o6mWt6EcQNOzRxlXe0G-KnuPAXGtvvvxjlE",
  "createdAt": "2025-02-07T22:17:54.401Z",
  "updatedAt": "2025-02-07T22:17:57.954Z",
  "__v": 0
}
```