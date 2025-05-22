# Utilisation du GéoCaptcha

## Front

- Chargez l’API JavaScript

```html
<script src="https://geocaptcha.ign.fr/kingpin/lib.js"></script>
```

- Ajoutez un attribut `data-geocaptcha` au bouton du formulaire à contrôler, et passez une fonction de *callback* (ici `onSubmit`)

```html
<form action="/route" id="form">
    <!-- plein de champs HTML -->
    <button data-geocaptcha="onSubmit">Valider</button>
</form>
```

- Créez votre fonction de *callback* et appliquez votre logique après vérification (validation automatique du formulaire, appel API, etc.)

```js
// exemples

// validation du formulaire
function onSubmit() {
    document.getElementById('form').submit();
}

// appel API et gestion du token
function onSubmit(token) {
    fetch('/register?token=' + token)
}
```

**Note :** Il est possible de créer plusieurs GéoCaptcha par page. Chaque bouton de validation doit avoir son propre attribut `data-geocaptcha`.

Après vérification du GéoCaptcha, le champ `<input name="geocaptchaToken">` (qui contient le token de session) est automatiquement ajouté au formulaire, ce qui permet la validation classique (en HTML ou en JS).

### Avancé

Pour un contrôle avancé, il est possible de déclencher le GéoCaptcha au moment voulu. Par exemple :

```html
<form action="/route" id="form">
    <!-- plein de champs HTML -->
    <button>Valider</button>
</form>
```

```js
form.addEventListener('submit', evt => {
    evt.preventDefault();
    geoCaptcha.launch({
        submit(token){
            // handle token
        }
    });
});
```

Dans ce cas, le *token* ne sera pas ajouté au formulaire. Si vous souhaitez quand même l’ajouter automatiquement, passez l’objet formulaire dans l’option `form` du GéoCaptcha.

```js
form.addEventListener('submit', evt => {
    evt.preventDefault();
    geoCaptcha.launch({
        form: form,
        submit(){
            form.submit();
        }
    });
});
```

## Back (Vérification du token)

- Faites une requête pour vérifier la validité du GéoCaptcha
    - URL : `/challenge/{token}/validation`
    - Méthode : `GET`