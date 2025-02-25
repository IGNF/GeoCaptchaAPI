# Comment bien nommer ses commits ?

## Convention Angular :

On peut utiliser la convention Angular qui propose la syntaxe suivante : `<type>(<scope>): <sujet>  `


### Type du commit :

On distingue 9 types principaux de commit (il est possible d'étendre cette liste) :
- build : changement de dépendances, système de build
- ci : changements liés aux scripts d'intégration ou de configuration
- feat : ajout d'une fonctionnalité
- fix : correction d'un bug
- refactor : modification sans ajout de fonctionnalité ou d'amélioration des performances
- style : modification sans évolution de l'architecture du programme (indentation, renommage)
- docs : rédaction/mise à jour de la documentation
- test : ajout ou modification de tests
- revert : annulation commit --> syntaxe : revert <sujet commit annulé> <hash commit annulé>


### Scope : Partie affectée

Le scope décrit la partie du projet affectée par le commit. Il est possible, dans ce cas, d'utiliser le nom d'une classe ou d'un domaine plus général.


### Sujet :

Petite description succincte des changements introduits par le commit, attention à la limite sur le nombre de caractères.


### Lien avec les issues :

Il est possible de faire un lien avec une issue en cours dans le commit avec la syntaxe suivante : `#18`
Cela fera référence à l'issue numéro 18 du projet et le commit sera mentionné dans les commentaires de l'issue.
Ce lien est optionnel car tous les commits ne sont pas forcément reliés à une issue.


Ressources utiles:
- [https://buzut.net/cours/versioning-avec-git/bien-nommer-ses-commits](https://buzut.net/cours/versioning-avec-git/bien-nommer-ses-commits)
- [https://www.conventionalcommits.org/fr/v1.0.0-beta.3/](https://www.conventionalcommits.org/fr/v1.0.0-beta.3/)
