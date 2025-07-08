# language: fr
# Fonctionnalité : Gestion des challenges
# En tant qu'utilisateur ou développeur,
# Je veux pouvoir interagir avec l'API des challenges
# Afin de valider des captchas et sécuriser les interactions.

Fonctionnalité: Gestion des challenges

  Contexte:
    Étant donné que l'API est disponible à l'URL "http://localhost:3000/api/v1/challenge"

  Scénario: Obtenir un nouveau challenge avec un type valide
    Quand je fais une requête GET sur "/"
    Et je fournis le paramètre "type" avec la valeur "kingpin"
    Alors la réponse doit avoir un statut 200
    Et la réponse doit contenir un "challengeId"

  Scénario: Obtenir un nouveau challenge avec un type invalide
    Quand je fais une requête GET sur "/"
    Et je fournis le paramètre "type" avec la valeur "invalide"
    Alors la réponse doit avoir un statut 400
    Et la réponse doit contenir le message "error parsing type parameter"

  Scénario: Obtenir les ressources d’un challenge valide
    Étant donné qu’un "challengeId" valide est généré
    Quand je fais une requête GET sur "/<challengeId>"
    Alors la réponse doit avoir un statut 200
    Et la réponse doit contenir une ressource de type "image/webp" ou "application/json"

  Scénario: Obtenir les ressources d’un challenge avec un ID invalide
    Quand je fais une requête GET sur "/invalid-challenge-id"
    Alors la réponse doit avoir un statut 400
    Et la réponse doit contenir le message "Challenge ID parsing error"

  Scénario: Tenter de résoudre un challenge avec une réponse correcte
    Étant donné qu’un "challengeId" valide est généré
    Quand je fais une requête GET sur "/<challengeId>/attempt"
    Et je fournis le paramètre "value" avec une réponse correcte encodée en base64
    Alors la réponse doit avoir un statut 200
    Et la réponse doit contenir "result: true"

  Scénario: Tenter de résoudre un challenge avec une réponse incorrecte
    Étant donné qu’un "challengeId" valide est généré
    Quand je fais une requête GET sur "/<challengeId>/attempt"
    Et je fournis le paramètre "value" avec une réponse incorrecte encodée en base64
    Alors la réponse doit avoir un statut 200
    Et la réponse doit contenir "result: false"

  Scénario: Valider un challenge avec un ID valide
    Étant donné qu’un "challengeId" valide est généré
    Quand je fais une requête GET sur "/<challengeId>/validation"
    Alors la réponse doit avoir un statut 200
    Et la réponse doit contenir les informations de session

  Scénario: Valider un challenge avec un ID invalide
    Quand je fais une requête GET sur "/invalid-challenge-id/validation"
    Alors la réponse doit avoir un statut 400
    Et la réponse doit contenir le message "Challenge ID parsing error"