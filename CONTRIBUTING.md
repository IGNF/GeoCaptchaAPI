# Guide de Contribution

Merci de votre intérêt pour contribuer au projet GéoCaptcha ! Avant de commencer, veuillez prendre un moment pour lire les instructions ci-dessous afin de comprendre comment vous pouvez contribuer efficacement.

## Table des matières

1. [Code de conduite](#code-de-conduite)
2. [Comment contribuer](#comment-contribuer)
   - [Signaler un bug](#signaler-un-bug)
   - [Suggérer une fonctionnalité](#suggérer-une-fonctionnalité)
   - [Améliorer la documentation](#améliorer-la-documentation)
3. [Processus de développement](#processus-de-développement)
   - [Forker le dépôt](#forker-le-dépôt)
   - [Travailler sur une branche dédiée](#travailler-sur-une-branche-dédiée)
   - [Envoyer une Pull Request (PR)](#envoyer-une-pull-request-pr)
4. [Style de code](#style-de-code)
5. [Tests et vérifications](#tests-et-vérifications)
6. [Communiquer avec nous](#communiquer-avec-nous)

---

## Code de conduite

Notre projet suit un [Code de Conduite](./doc/developpeur/Code_de_conduite/) afin d'assurer un environnement respectueux et inclusif pour tous. Veuillez-vous y conformer dans toutes vos interactions avec la communauté. Vous y trouverez notamment des documentations sur :

- les bonnes pratiques de [commmits](./doc/developpeur/doc_commit.md)
- la création d'[issues](./doc/doc_issues.md)
- les règles de [tests](./doc/developpeur/tests.md)

---

## Comment contribuer

### Signaler un bug

Si vous trouvez un bug, veuillez :
1. Vérifier que le bug n'a pas déjà été signalé en consultant les [issues ouvertes](https://github.com/[nom-du-projet]/issues).
2. Si ce n'est pas le cas, créez une nouvelle issue en décrivant clairement :
   - Les étapes pour reproduire le problème.
   - Le comportement attendu vs. le comportement observé.
   - La version utilisée (si applicable).

Des templates sont à votre disposition lorsque vous ouvrez une issue. Merci d'utiliser le template bug dans ce cas.

### Suggérer une fonctionnalité

Vous avez une idée pour améliorer le projet ? Exposez-la sous forme d'issue, en expliquant :
- Pourquoi cette fonctionnalité serait utile.
- Une proposition de mise en œuvre.
- Les bénéfices attendus pour les utilisateurs.

Vous pouvez utiliser le template pour proposer une nouvelle fonctionalité.

### Améliorer la documentation

La documentation est cruciale ! Si vous repérez une erreur, ou si vous pouvez clarifier une partie du projet, vous êtes invité à soumettre une pull request (PR) pour corriger ou améliorer la documentation.

---

## Processus de développement

### Forker le dépôt

1. Forkez le dépôt officiel en cliquant sur le bouton "Fork".
2. Clonez votre fork localement :

```bash
git clone https://github.com/[votre-utilisateur]/[nom-du-projet].git
cd GeocaptchaAPI
```

## Travailler sur une branche dédiée

Créez une nouvelle branche dédiée à votre contribution. Utilisez un nom de branche explicite : 

```bash
git checkout -b feature/nom-de-la-fonctionnalité
```

## Envoyer une Pull Request (PR)

Une fois vos changements terminés :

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

Pour garantir une qualité de code cohérente:

- Suivez les conventions définies dans le [STYLE.md]()
- Utiliser l'indentation, les noms de variables et les bonnes pratiques spécifiques au langage du projet
- Exécuter un linter avent de soumettre votre PR pour corriger automatiquement les erreurs de style

# Tests et vérifications

Avant de soumettre une PR:

- Vérifiez que tous les tests passent localement avec la commande :
```bash
TODO
```
- Ajouter des tests pour toute nouvelle fonctionnalité ou correction de bug.
- Si vous ne savez pas comment écrire un test, nh'ésitez pas à demander de l'aide dans votre PR ou issue.

# Communiquer avec nous

Si vous avez des questions, des doutes, ou besoin d'aide, n'hésitez pas à nous contacter via :
 - **Issues GitHub**: Pour les discussions liées au projet et aux bugs.
 - **Email** ? autre ?
