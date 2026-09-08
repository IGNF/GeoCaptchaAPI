# Objet Session

Cycle de vie d'une session 


## Création d'une session (/challenge):

| Champ | Nature | Valeur calculee a la creation | Valeur calculee a la creation (fallback) |
|---|---|---|---|
| _id | Identifiant technique MongoDB | ObjectID généré par MongoDB |
| captcha.type | Type de captcha (string) | kingpin ou quiz |
| captcha.challenge | Donnees du challenge (objet) | informations du kingpin ou du quiz |
| ip | IP source (string) | ip source du client obtenue par le header X-FORWARDED-FOR |
| success | Statut booleen de reussite | false |
| attempts | Nombre d'essais (number) | 0 |
| available | Disponibilite de la session (boolean) | true |
| begin | Timestamp de debut | Date.now() |
| end | Timestamp de fin | null |
| referer | Referer normalise (string) | Valeur du header referer |
| visited | Flag de consultation (boolean) | false |
| challengeId | JWT Token chiffré en A256CBC-HS512 | Token du challenge créé pour la session |
| response | réponse utilisateur | null |
| createdAt | Timestamp technique (Mongoose timestamps) | Genere automatiquement a l'insertion |
| updatedAt | Timestamp technique (Mongoose timestamps) | Genere automatiquement a l'insertion |


## Après une première tentative de résolution par le client (/challenge/attempt) :

Condition : header referer et ip cliente identiques

| Champ | Nature | Valeur calculee a la creation | Valeur calculee a la creation (fallback) |
|---|---|---|---|
| success | Statut booleen de reussite | true (si réussite) / false (si échec) |
| attempts | Nombre d'essais (number) | 1 |
| available | Disponibilite de la session (boolean) | false |
| end | Timestamp de fin | Date.now() si success == true |
| visited | Flag de consultation (boolean) | false |
| response | réponse utilisateur | réponse de l'utilisateur (elle ne sera pas changée par la suite en cas de nouvelle tentative) |
| updatedAt | Timestamp technique (Mongoose timestamps) | Genere automatiquement lors de la mise à jour |


## Après une demande de validation du backend de l'application cliente (/challenge/validation) :

| Champ | Nature | Valeur calculee a la creation | Valeur calculee a la creation (fallback) |
|---|---|---|---|
| visited | Flag de consultation (boolean) | true |
| updatedAt | Timestamp technique (Mongoose timestamps) | Genere automatiquement lors de la mise à jour |


## A partir de la seconde tentative de résolution (/challenge/attempt):

| Champ | Nature | Valeur calculee a la creation | Valeur calculee a la creation (fallback) |
|---|---|---|---|
| success | Statut booleen de reussite | false |
| attempts | Nombre d'essais (number) | valeur précédente + 1 |
| available | Disponibilite de la session (boolean) | false |
| updatedAt | Timestamp technique (Mongoose timestamps) | Genere automatiquement lors de la mise à jour |

