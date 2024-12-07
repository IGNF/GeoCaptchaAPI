/* global geoCaptcha */

// Prism: highlighting code blocks
import 'prismjs';
import 'prismjs/components/prism-markup-templating';
import 'prismjs/components/prism-php';
import 'prismjs/plugins/keep-markup/prism-keep-markup';

// launch geocaptcha
let bouton = document.getElementById('bouton');
bouton.addEventListener('click', (evt) => {
  evt.preventDefault();
  geoCaptcha.launch({
    submit(token) {
      document.getElementById('validation').innerText =
        'Token : ' + token.substr(-15) + '...';
    },
  });
});
