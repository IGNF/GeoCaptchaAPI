# Guide de Contribution

Merci de votre intérêt pour contribuer au projet GéoCaptcha ! Avant de commencer, veuillez prendre un moment pour lire les instructions ci-dessous afin de comprendre comment vous pouvez contribuer efficacement.

## Table des matières

1. [Code de conduite](#code-de-conduite)
2. [Comment contribuer](#comment-contribuer)
   - [Signaler un bug ou suggérer une fonctionnalité](#signaler-un-bug-ou-suggérer-une-fonctionnalité)
   - [Améliorer la documentation](#améliorer-la-documentation)
3. [Processus de développement](#processus-de-développement)
   - [Forker le dépôt](#forker-le-dépôt)
   - [Travailler sur une branche dédiée](#travailler-sur-une-branche-dédiée)
   - [Proposer une Pull Request (PR)](#proposer-une-pull-request-pr)
   - [Ecrire des tests][#ecrire-des-tests]
4. [Style de code](#style-de-code)
5. [Tests et vérifications](#tests-et-vérifications)
6. [Communiquer avec nous](#communiquer-avec-nous)

---

## Code de conduite


Veuillez être respectueux et inclusif dans toutes vos interactions avec la communauté. 

---

## Comment contribuer

### Signaler un bug ou suggérer une fonctionnalité

Veuillez suivre la procédure décrite ici : [gestion des issues](doc/conventions/issues.md)


### Améliorer la documentation

La documentation est cruciale ! Si vous repérez une erreur ou si vous pouvez clarifier une partie du projet, vous êtes invités à soumettre une pull request (PR) pour corriger ou améliorer la documentation.

---

## Processus de développement

### Forker le dépôt

1. Forkez le dépôt officiel en cliquant sur le bouton "Fork".
2. Clonez votre fork localement :

```bash
git clone https://github.com/[votre-utilisateur]/[nom-du-projet].git
cd [nom-du-projet]
```

## Travailler sur une branche dédiée

Créez une nouvelle branche dédiée à votre contribution. Utilisez un nom de branche explicite : 

```bash
git checkout -b feature/nom-de-la-fonctionnalite
```

## Proposer une Pull Request (PR)

Une fois vos changements terminés et après avoir executer le linter :

1. Assurez-vous que le projet est bien à jour avec la branche principale :

```bash
git fetch origin
git merge origin/main
```

2. Poussez votre branche vers votre dépôt forké :

```bash
git push origin feature/nom-de-la-fonctionnalité
```

3. Ouvrez une pull request (PR) vers le dépôt principal, en décrivant clairement :
- Les changements effectués
- Les raisons de ces changements
- Comment tester ces changements (si applicable).

Merci de suivre le [format des Pull Requests](.github/pull_request_template.md) existantes pour uniformiser les contributions.


# Style de code

Pour garantir une qualité de code cohérente suivre les conventions définies dans le [fichier de style](doc/conventions/styles.md)

# Tests et vérifications

Avant de soumettre une PR, 3 vérifications doivent être réalisées sans erreur :

- [tests automatiques](./doc/conventions/automatic-tests.md), basés sur Mocha / Chai 
- [tests manuels complémentaires](./doc/conventions/manuals-tests.md) aux tests automatiques
- analyse syntaxique (ESLint avec la configuration spécifique esling.cinfig.js du dépôt)

Vous pouvez ajouter des tests pour toute nouvelle fonctionnalité ou correction de bug.

Enfin, un guide pour évaluer les performances de la solution est proposé afin d'évaluer les capacités de votre propre installation de l'API : [guide performance](./doc/performance.md)


# Communiquer avec nous

Si vous avez des questions, des doutes, ou besoin d'aide, n'hésitez pas à nous contacter via :
 - **Issues GitHub**: Pour les discussions liées au projet et aux bugs.
 - **Email**: geocaptcha@ign.fr
