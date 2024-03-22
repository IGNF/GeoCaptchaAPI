/* eslint strict: ["error", "global"] */
/* global callback */

'use strict';

// const svc = 'http://localhost:3000';
const svc = 'https://geocaptcha-api.mut-dev.ign.fr';

function load(filename, type, cb) {
  const url = `${svc}/kingpin/assets/${filename}.${type}`;

  if (type === 'css') {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = url;
    document.head.appendChild(link);
  }
  if (type === 'js') {
    const script = document.createElement('script');
    script.src = url;
    document.head.appendChild(script);

    script.onload = cb;
  }
}

// eslint-disable-next-line no-unused-vars
function initCaptcha(id) {
  const captcha = document.getElementById(id);
  const dialog = document.createElement('dialog');
  captcha.append(dialog);

  function cb() {
    callback(dialog);
  }

  load('captcha', 'css');
  load('captcha', 'js', cb);

  dialog.showModal();
}
