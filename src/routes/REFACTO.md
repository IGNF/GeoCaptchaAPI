# REFACTO code



On part de app.js et on identifie tout ce qui ne vas pas.

## oneglobals

doit fournit les interfaces mais ne doit pas charger les valeurs, à faire selon le projet

## fichiers de routes propres à chaque type de challenge

on doit avoir un fichier de route challenge qui charge dynamiquement les différents challenges
et un fichier de route admin qui charge dynamiquement les routes d'admin de ces différents challenges

## route authroute

auth est un middleware, pas une route
=> il doit être ignoré sur les routes publiques

## route proxytile inutile



Le modèle mongo doit être plus générique

Lors de l'initialisation de la base, on doit charger tous ls schémas dispos, de manière générique






