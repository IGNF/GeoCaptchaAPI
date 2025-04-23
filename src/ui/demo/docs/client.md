---

layout: docs.njk
title: GéoCaptcha - Documentation

---

# Intégrer le GéoCaptcha

Il existe deux solutions pour faire appel au GéoCaptcha coté client, un **mode simple** et un **mode avancé**.

Dans les deux cas, il faut d’abord charger l’API JavaScript

<pre><code class="language-html">&lt;script src="https://geocaptcha.ign.fr/api/v1/lib.js">&lt;/script></code></pre>

## Mode simple

**Ajoutez un attribut `data-geocaptcha` au bouton du formulaire à contrôler**, et passez une fonction de *callback* (ici `onSubmit`)

<pre><code class="language-html">&lt;form action="/route" id="form">
  &lt;!-- plein de champs HTML -->
  &lt;button <mark>data-geocaptcha</mark>="onSubmit">Valider&lt;/button>
&lt;/form></code></pre>

Le GéoCaptcha se lance automatiquement lorsque l’utilisateur valide le formulaire. Après sa vérification, le champ `<input name="geocaptchaToken">` (qui contient le token de session) est automatiquement ajouté au formulaire.

**Dans votre fonction de *callback*, appliquez alors la logique de votre choix** (validation automatique du formulaire, appel API, etc.). Voici deux exemples :

<pre><code class="language-js">// validation classique du formulaire
function onSubmit() {
  document.getElementById('form').submit();
}</code></pre>

<pre><code class="language-js">// appel API d’authentification
function onSubmit(token) {
  fetch('/register?token=' + token)
}</code></pre>

**Note :** Il est possible de créer plusieurs GéoCaptcha par page. Chaque bouton de validation doit avoir son propre attribut `data-geocaptcha`.

Enfin, **ajoutez un texte explicatif pour informer vos utilisateurs** qu’un Captcha est nécessaire. Vous trouverez un exemple dans [les bonnes pratiques en matière d’accessibilité](/docs/a11y).

## Mode avancé

Pour un contrôle plus précis (pré-validation de champs, lancement du GéoCaptcha en début de formulaire, etc. ), il est possible de déclencher le GéoCaptcha au moment voulu. Pour cela, pas d’utilisation de l’attribut `data-geocaptcha`, mais appel à la fonction `geoCaptcha.launch()`. Par exemple :

<pre><code class="language-html">&lt;form action="/route" id="form">
  &lt;!-- plein de champs HTML -->
  &lt;button>Valider&lt;/button>
&lt;/form>
</code></pre>
<pre><code class="language-js">let form = document.getElementById('form');
form.addEventListener('submit', evt => {
  evt.preventDefault();
  <mark>geoCaptcha.launch</mark>({
    submit(token){
      // handle token
    }
  });
});</code></pre>

La fonction `geoCaptcha.launch()` prends en paramètres un objet contenant une clé `submit`. Cette fonction `submit` est appelée automatiquement après vérification du GéoCaptcha, et reçoit le token de session. Dans ce cas, le token ne sera pas ajouté au formulaire. Si vous souhaitez quand même l’ajouter automatiquement, passez l’objet formulaire dans l’option `form` du GéoCaptcha, comme ci-dessous.

<pre><code class="language-js">let form = document.getElementById('form');
form.addEventListener('submit', evt => {
  evt.preventDefault();
  geoCaptcha.launch({
    <mark>form: form</mark>,
    submit(){
      form.submit();
    }
  });
});</code></pre>
