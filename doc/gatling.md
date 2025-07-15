# Définition du test de performance

## Scénario :

Répartition des requêtes :

- healthcheck => 1%
    - 1 requête :
        - T0 : /health
            - assertion : parse du JSON
- Kingpin => 80 %
    - 4 applications (app-client-app0[1-4])
    - 4 requêtes successives :
        - T0 : /challenge
            - pré-requis : utiliser le referer du appId
            - assertion: parse du challengeId
        - T1 : /challenge/:id
            - pré-requis : utiliser le referer du appId
            - assertion: récupération d'un buffer
        - T2 + alea (5 et 20 secondes) : /challenge/:id/attempt
            - pré-requis : utiliser le referer du appId
            - assertion: parse du JSON
        - T3 + alea (1 et 5 mn) : /challenge/:id/validation
            - pré-requis : authentification avec appid / apiKey, utiliser le referer
            - assertion : parse du JSON
- Quiz => 19 %
    - 4 applications (app-client-app0[1-4])
    - 4 requêtes successives :
        - T0 : /challenge
        - T1 : /challenge/:id
        - T2 + alea (5 et 20 secondes) : /challenge/:id/attempt
        - T3 + alea (1 et 5 mn) : /challenge/:id/validation
