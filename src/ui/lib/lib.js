/* global API_STATIC_ENDPOINT */

window.geoCaptcha = {
  captchas: [],
  launch(opts) {
    // TODO: lib is not loaded yet
    // warn if lib not ready yet ?
    // for now: store captchas ?
    this.captchas.push({ opts });
  },
};

// load JS
let script = document.createElement('script');
script.src = `${API_STATIC_ENDPOINT}/captcha.js`;
script.async = true;
document.head.appendChild(script);
