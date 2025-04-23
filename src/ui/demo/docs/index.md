---

layout: docs.njk
title: GéoCaptcha - Documentation

---

# Fonctionnement

Le principe de fonctionnement du GéoCaptcha est classique :

- [intégrez le GéoCaptcha coté client](/docs/client), afin de sécuriser un formulaire
- les utilisateurs tentent de résoudre le défi (un token est récupéré)
- vous envoyez ce token à votre applicatif
- coté serveur, [vous vérifiez que le token est bien valide](/docs/serveur)

Coté client, le GéoCaptcha est transparent, lié au bouton sur lequel il a été spécifié, et se lance en modale au dessus de tous les autres éléments. *Note : il n’est pas prévu d’autres modes pour l’instant (bloc directement intégré dans la page par exemple), mais dites-nous si c’est une chose que vous souhaiteriez voir.*

<button type="button" id="bouton" class="btn btn-primary">Testez le GéoCaptcha</button>
