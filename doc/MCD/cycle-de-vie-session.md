# Cycle de vie d'une session

l'exemple utilisera une session avec un challenge Kingpin

Vocabulaire :

- captcha : localisation et stockage des ressources nécessaires à la construction d'un challenge, exemple Kingpin sur la ville de Marseille
- challenge : utilisation d'un captcha pour générer un défi, exemple : Kingpin sur la ville de Marseille, avec une rotation de 47°
- session : stockage en BDD du comportement d'un utilisateur pendant la résolution d'un challenge

Pré-requis :

- l'application cliente est enregistrée dans le Géocaptcha (1 application cliente == 1 CUser)
  - l'application cliente fournit une adresse email et un referer
  - l'application se voit attribuée un appId (identifiant) et une apiKey (secret)

Phase 1 : l'utilisateur contacte l'application cliente

- l'utilisateur consomme une fonction de l'application cliente
- l'application cliente veut évaluer la probabilité que l'utilisateur ne soit pas pas un robot
- l'application cliente charge la librairie cliente JS sur le navigateur de l'utilisateur


Phase 2 : l'utilisateur doit résoudre le challenge proposé

- la librairie cliente demande un challege à l'API (GET /challenge)
  - elle reçoit un JWT (challengeId) qu'elle communiquera à tous les autres appels à l'API
  - elle demande à récupérer les informations du challenge (par exemple les images) : GET /challege/{challengeId}
  - elle propose le challenge à l'utilisateur
- l'utilisateur propose une réponse au challenge (réponse à une question ou un angle de rotation pour faire correspondre des images)
- la librairie cliente vérifie la réponse
  - elle appelle l'API (GET /challenge/{challengeId}/attempts) pour connaître la réponse (réussite ou échec de l'utilisateur)
  - en cas d'échec, elle initie un nouveau challenge (on repart à la Phase 2)
  - en cas de réussite, elle renvoie sur l'application cliente (challengeId et réponse de l'utilisateur sont fournis à l'application cliente)

Phase 3 : l'application cliente récupère les informations sur le challenge

- l'application cliente interroge l'API (GET /challenge/{challengeId}/validation) en fournissant :
  - ses credentials (appId et apiKey)
  - challengeId
- le retour lui permet de savoir si l'utilisateur a réussi le challenge

Analyse des codes retours :

champ | définition et contraintes
----- | -----
**type** | indique le type de challenge qu'a choisi l'utilisateur (kingpin ou accessible / quiz)
**ip** | ip de l'utilisateur, si différentes ips sont utilisées pour une même session, available passe à false et success passe à false
**success** | indique si l'utilisateur a réussi le challenge
**attempts** | nombre d'appels à /challenge/{challengeId}/attempts, si > 1, available passe à false et success passe à false
**available** | est-il est encore possible de résoudre le challenge ?
**begin** | date / heure de création du challenge (génération du JWT challengeId)
**end** | date / heure de réponse du challenge
**referer** | referer renvoyé par la librairie cliente JS (referer de l'application cliente), le referer reçu est comparé avec le referer enregistré dans CUsers pour l'application cliente 
**visited** | l'application cliente (côté backend) a vérifié que l'utilisateur a réussi le challenge ou non (/challenge/{challengeId}/validation) 
**challengeId** | JWT généré lors de la génération du challenge
**createdAt** | date / heure de création du document dans la collections des sessions
**updatedAt** | date / heure de la dernière mise à jour du document dans la collection des sessions