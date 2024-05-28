import { API_ENDPOINT, API_BASE_URL } from 'env';

window.geoCaptcha = {
  captchas: [],
  launch(opts) {
    // TODO: lib is not loaded yet
    // warn if lib not ready yet ?
    // for now: store captchas ?
    this.captchas.push({ opts });
  },
};

const API_URL = `${API_ENDPOINT}${API_BASE_URL}`;

// load JS
let script = document.createElement('script');
script.src = `${API_URL}/captcha.js`;
script.async = true;
document.head.appendChild(script);

// load CSS
let link = document.createElement('link');
link.rel = 'stylesheet';
link.href = `${API_URL}/captcha.css`;
document.head.appendChild(link);
