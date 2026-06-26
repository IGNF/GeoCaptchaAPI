/* global API_ENDPOINT */

window.geoCaptcha = {
  captchas: [],
  launch(opts) {
    // TODO: lib is not loaded yet
    // warn if lib not ready yet ?
    // for now: store captchas ?
    this.captchas.push({ opts });
  },
};

// dsfr ?
let dsfr = null;
if (document.currentScript && URLSearchParams) {
  let currentScript = document.currentScript;
  let url = new URL(currentScript.src);
  let params = new URLSearchParams(url.search);
  dsfr = params.get('dsfr');
}

let filename = `captcha${dsfr ? '-dsfr' : ''}${window.HTMLDialogElement === undefined ? '-polyfill' : ''}.js`;

// load JS
let script = document.createElement('script');
script.src = `${API_ENDPOINT}/${filename}`;
script.async = true;
document.head.appendChild(script);
