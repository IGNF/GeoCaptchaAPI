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

let filename = `captcha${window.HTMLDialogElement === undefined ? '-polyfill' : ''}.js`;

// load JS
let script = document.createElement('script');
script.src = `${API_ENDPOINT}/${filename}`;
script.async = true;
document.head.appendChild(script);
