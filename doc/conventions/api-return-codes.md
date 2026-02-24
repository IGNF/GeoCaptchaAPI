# Codes de retour de l'API GeoCaptcha

Ce document liste les codes de retour HTTP pour l'ensemble des routes de l'API.

NB : Généré le 25/1/2026 sur branche dev

## Route Challenge

Ces routes sont accessibles sans authentification (sauf `/validation` qui nécessite une clé API).

| Route | Méthode | Codes Retour | Description |
| :--- | :---: | :---: | :--- |
| `/challenge` | `GET` | **200** | Challenge créé avec succès |
| | | **400** | Paramètre manquant ou malformé |
| | | **500** | Erreur serveur |
| `/challenge/{challengeId}` | `GET` | **200** | Ressources du challenge (image/json) récupérées |
| | | **400** | Challenge invalide ou expiré |
| | | **500** | Erreur serveur |
| `/challenge/{challengeId}/attempt` | `GET` | **200** | Tentative traitée (succès ou échec du challenge) |
| | | **400** | Paramètre manquant ou malformé |
| | | **500** | Erreur serveur |
| `/challenge/{challengeId}/validation` | `GET` | **200** | Statut de validation récupéré |
| | | **400** | Requête invalide |
| | | **403** | Accès interdit (Clé API invalide) |
| | | **500** | Erreur serveur |

## Route Health check

| Route | Méthode | Codes Retour | Description |
| :--- | :---: | :---: | :--- |
| `/health` | `GET` | **200** | Statut de l'application (Healthcheck) |
| | | **500** | Erreur serveur |

## Routes d'Administration (Admin API)

Ces routes nécessitent une authentification via `x-api-key` et `x-app-id`.

### Gestion des Utilisateurs (Cusers)

| Route | Méthode | Codes Retour | Description |
| :--- | :---: | :---: | :--- |
| `/admin/cuser` | `GET` | **200** | Liste des utilisateurs récupérée |
| | | **400** | Paramètres de pagination invalides |
| | | **403** | Accès interdit |
| | | **500** | Erreur serveur |
| `/admin/cuser` | `POST` | **201** | Utilisateur créé |
| | | **400** | Données invalides ou utilisateur existant |
| | | **403** | Accès interdit |
| | | **500** | Erreur serveur |
| `/admin/cuser/{appId}` | `GET` | **200** | Utilisateur trouvé |
| | | **400** | ID invalide |
| | | **403** | Accès interdit |
| | | **404** | Utilisateur non trouvé |
| | | **500** | Erreur serveur |
| `/admin/cuser/{appId}` | `PUT` | **204** | Utilisateur mis à jour (pas de contenu) |
| | | **400** | Données invalides |
| | | **403** | Accès interdit |
| | | **404** | Utilisateur non trouvé |
| | | **500** | Erreur serveur |
| `/admin/cuser/{appId}` | `DELETE` | **204** | Utilisateur supprimé (pas de contenu) |
| | | **400** | ID invalide |
| | | **403** | Accès interdit |
| | | **404** | Utilisateur non trouvé |
| | | **500** | Erreur serveur |
| `/admin/cuser/{appId}/renew` | `POST` | **200** | Clé API renouvelée |
| | | **400** | ID invalide |
| | | **403** | Accès interdit |
| | | **500** | Erreur serveur |

### Gestion des Sessions

| Route | Méthode | Codes Retour | Description |
| :--- | :---: | :---: | :--- |
| `/admin/session` | `GET` | **200** | Liste des sessions récupérée |
| | | **400** | Paramètres invalides |
| | | **403** | Accès interdit |
| | | **500** | Erreur serveur |
| `/admin/session/{sessionId}` | `GET` | **200** | Session trouvée |
| | | **400** | ID invalide |
| | | **403** | Accès interdit |
| | | **500** | Erreur serveur |
| `/admin/session/{sessionId}` | `DELETE` | **204** | Session supprimée |
| | | **400** | ID invalide |
| | | **403** | Accès interdit |
| | | **404** | Session non trouvée |
| | | **500** | Erreur serveur |

### Gestion des Captchas (Kingpin)

| Route | Méthode | Codes Retour | Description |
| :--- | :---: | :---: | :--- |
| `/admin/kingpin` | `GET` | **200** | Liste des captchas Kingpin |
| | | **400** | Paramètres invalides |
| | | **403** | Accès interdit |
| | | **500** | Erreur serveur |
| `/admin/kingpin` | `POST` | **201** | Captcha Kingpin ajouté |
| | | **400** | Données invalides |
| | | **403** | Accès interdit |
| | | **500** | Erreur serveur |
| `/admin/kingpin/{kingpinId}` | `GET` | **200** | Captcha Kingpin trouvé |
| | | **400** | ID invalide |
| | | **403** | Accès interdit |
| | | **500** | Erreur serveur |
| `/admin/kingpin/{kingpinId}` | `DELETE` | **204** | Captcha Kingpin supprimé |
| | | **400** | ID invalide |
| | | **403** | Accès interdit |
| | | **500** | Erreur serveur |
| `/admin/kingpin/{kingpinId}/deactivate`| `POST` | **200** | Captcha désactivé |
| | | **400** | ID invalide |
| | | **403** | Accès interdit |
| | | **500** | Erreur serveur |
