# Diagramme de sequence - Validation GeoCaptcha

Ce diagramme decrit le flux complet de validation d'un GeoCaptcha entre le client, l'API GeoCaptcha et la verification cote serveur applicatif.

## Flux nominal

```mermaid
sequenceDiagram
    autonumber
    actor U as Utilisateur
    participant B as Client Web
    participant W as Widget GeoCaptcha JS
    participant A as API GeoCaptcha
    participant T as Service Token
    participant S as Sessions (MongoDB)
    participant C as Moteur Challenge
    participant APP as Serveur Applicatif Client
    participant CU as CUsers (appId/referer)

    U->>B: Clic sur bouton protege
    B->>W: launch() / data-geocaptcha callback

    W->>A: GET /api/v1/challenge?type=kingpin\nHeader: referer
    A->>C: makeChallenge(type)
    C-->>A: challengeData
    A->>S: create(type, ip, referer, challengeData)
    S-->>A: sessionId
    A->>T: generateToken({sessionId, time, type})
    T-->>A: challengeId (JWE)
    A->>S: add_challenge(sessionId, challengeId)
    A-->>W: 200 { challengeId }

    W->>A: GET /api/v1/challenge/{challengeId}\nHeader: referer
    A->>T: readToken(challengeId)
    T-->>A: payload(sessionId, time)
    A->>S: getObject(sessionId)
    S-->>A: session
    A->>A: Verif referer + IP
    A->>C: getRessource(session.captcha)
    C-->>A: image / media
    A-->>W: 200 resource

    U->>W: Repond au challenge
    W->>A: GET /api/v1/challenge/{challengeId}/attempt?value=base64(json)\nHeader: referer
    A->>T: readToken(challengeId)
    T-->>A: payload(sessionId)
    A->>S: getObject(sessionId)
    S-->>A: session
    A->>A: Verif referer + IP
    A->>C: testChallenge(challenge, infos)
    C-->>A: isHuman (true/false)
    A->>S: update(sessionId, ip, referer, infos, isHuman)
    S-->>A: test (1|0|N)
    A-->>W: 200 { result, msg }

    Note over B,APP: Le token challengeId est transmis au back applicatif (form field ou API)

    APP->>A: GET /api/v1/challenge/{challengeId}/validation\nHeaders: x-app-id, x-api-key
    A->>T: readToken(challengeId)
    T-->>A: payload(sessionId)
    A->>S: read(sessionId)
    S-->>A: session publique (success, attempts, ...)
    A->>CU: find(appId) -> referers autorises
    CU-->>A: referer(s) app
    A->>A: Verif appReferer includes session.referer
    A-->>APP: 200 { result: session.success, msg: session }
```

## Version simplifiee (non technique)

Ce schema est destine aux equipes produit, support et metier.

```mermaid
    sequenceDiagram
        autonumber
        actor U as Utilisateur
        participant SITE as Site Client
        participant G as Service GeoCaptcha
        participant APP as Serveur du Site

        U->>SITE: Clique sur "Valider"
        SITE->>G: Demande un GeoCaptcha
        G-->>SITE: Affiche le challenge

        U->>SITE: Repond au challenge
        SITE->>G: Envoie la reponse
        G-->>SITE: Retourne un token de verification

        SITE->>APP: Transmet le token avec le formulaire
        APP->>G: Verifie le token

        alt Token valide
            G-->>APP: Validation OK
            APP-->>SITE: Action autorisee (ex: soumission)
        else Token invalide
            G-->>APP: Validation KO
            APP-->>SITE: Action refusee + message utilisateur
        end
```

### Resume metier

- Le captcha prouve qu'un humain a interagi.
- Le site ne doit jamais faire confiance uniquement au front.
- La decision finale se fait toujours cote serveur applicatif, apres verification du token.

## Cas d'erreur importants

```mermaid
sequenceDiagram
    autonumber
    participant W as Widget/Client
    participant A as API GeoCaptcha

    W->>A: Requete challenge, resource, attempt ou validation
    alt Parametres invalides
        A-->>W: 400 (validationResult)
    else Token invalide/illisible
        A-->>W: 400 Challenge ID parsing error
    else Session absente, referer ou IP non concordants
        A-->>W: 400 Bad Request / no data available
    else Tentatives multiples
        A-->>W: 200 { result:false, msg:"too much attempts" }
    else Erreur interne
        A-->>W: 500 internal server error / no challenge available
    end
```

## Points d'integration a retenir

- Le header `referer` est obligatoire sur les routes de challenge.
- Le endpoint `validation` est une route privee et exige `x-app-id` + `x-api-key` (hors fallback mode).
- La verification finale cote applicatif doit utiliser `/challenge/{token}/validation`, pas uniquement le retour de `/attempt`.
- `/attempt` est utilisé par le front javascript (sur le navigateur de l'utilisateur) pour valider le captcha. Il est possible à un utilisateur de modifier le code Javascript pour réussir toujours `/attempt`
- `/validation` est exécuté côté backend (sur nos serveurs) pour vérifier que le client a effectivement réussi ou s'il tente un hack
