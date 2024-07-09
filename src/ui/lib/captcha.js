/* global API_ENDPOINT, API_BASE_URL */

import dialogPolyfill from 'dialog-polyfill';
import { kingpin } from './kingpin/kingpin';

import css from './captcha.css';

const API_URL = `${API_ENDPOINT}${API_BASE_URL}`;
const API_CHALLENGE = `${API_URL}/challenge`;
const CHALLENGE_TYPE = 'kingpin';

let captchaToken = null;

const ERRORS = {
  libNotLoaded: 'Ce fichier ne doit pas être chargé directement',
};

const TXTS = {
  validationButton: 'Vérifiez',
  validationSubmit: 'En cours de vérification…',
  validationSuccess: 'Vérification réussie',
  validationFail: 'Vérification échouée',
  reloadButton: 'Demandez un nouveau captcha',
};

// get geocaptcha
let geoCaptcha = window.geoCaptcha || null;

if (!geoCaptcha) {
  throw new Error(ERRORS.libNotLoaded);
}

// overwrite launch function
geoCaptcha.launch = (opts = {}) => {
  // TODO: how to deal with already launched geocaptcha => handle by dev?
  let dialogGeoCaptcha = createGeoCaptcha(opts);
  dialogGeoCaptcha.showModal();
  dialogGeoCaptcha.classList.add('open');
};

// run awaiting launches
for (let captcha of geoCaptcha.captchas) {
  geoCaptcha.launch(captcha);
}

// find «automatic» geocaptchas, and init them
let buttons = document.querySelectorAll(`[data-geocaptcha]`);
buttons.forEach(initialize);

function initialize(button) {
  // what form ?
  let form = button.form;
  // add event
  form.addEventListener('submit', eventFn);
  // store options
  // TODO: what if fn is not on window ?
  form._geoCaptchaSubmit = window[button.dataset.geocaptcha];
}

function eventFn(evt) {
  // if already prevented, break = allow user to execute JS before captcha
  if (evt.defaultPrevented) {
    return false;
  }

  // prevent action
  evt.preventDefault();

  // launch geocaptcha
  let opts = { form: evt.target, submit: evt.target._geoCaptchaSubmit };
  geoCaptcha.launch(opts);
}

function createGeoCaptcha(opts) {
  // add shadow dom
  let dialogShadowElement = document.createElement('div');
  document.body.appendChild(dialogShadowElement);
  let dialogShadow = dialogShadowElement.attachShadow({ mode: 'closed' });

  // add styles
  let style = document.createElement('style');
  style.textContent = css;
  dialogShadow.appendChild(style);

  // the dialog
  let dialog = document.createElement('dialog');
  dialog.classList.add('geocaptcha');
  dialogShadow.append(dialog);

  // polyfill
  dialogPolyfill.registerDialog(dialog);

  // add events
  // when cancel (esc key)
  dialog.addEventListener('cancel', (evt) => {
    evt.preventDefault();
    dialog.classList.remove('open');
    dialog.ontransitionend = () => {
      dialog.close();
    };
  });
  // when closed
  dialog.addEventListener('close', () => {
    document.body.removeChild(dialogShadowElement);
  });

  // add wrapper
  let dialogWrapper = document.createElement('div');
  dialogWrapper.classList.add('geocaptcha-wrapper');
  dialog.append(dialogWrapper);

  // add card
  let card = document.createElement('div');
  card.classList.add('card');
  dialogWrapper.appendChild(card);

  // add a title
  let title = document.createElement('p');
  title.classList.add('title');
  // create specific title
  if (CHALLENGE_TYPE === 'kingpin') {
    title.innerText = kingpin.title;
  }
  card.appendChild(title);

  // add captcha box
  let captcha = document.createElement('div');
  captcha.classList.add('captcha');
  card.appendChild(captcha);
  // prevent unwanted gesture (on mobile)
  captcha.addEventListener('touchstart', (evt) => {
    evt.preventDefault();
  });

  // create specific captcha
  createCaptchaByType(dialog);

  // add buttons container
  let buttonContainer = document.createElement('div');
  buttonContainer.classList.add('button-container');

  // add reload button
  let buttonReload = document.createElement('button');
  buttonReload.type = 'button';
  buttonReload.classList.add('button', 'button-reload');
  buttonReload.innerText = TXTS.reloadButton;
  buttonReload.title = TXTS.reloadButton;
  buttonReload.addEventListener('click', () => {
    createCaptchaByType(dialog);
  });
  buttonContainer.appendChild(buttonReload);

  // add verify button
  let buttonVerify = document.createElement('button');
  buttonVerify.classList.add('button');
  buttonVerify.innerText = TXTS.validationButton;
  buttonVerify.setAttribute('role', 'button');
  buttonContainer.appendChild(buttonVerify);

  card.appendChild(buttonContainer);

  // add header (brand + close button)
  let dialogHeader = document.createElement('div');
  dialogHeader.classList.add('header');
  dialogWrapper.appendChild(dialogHeader);

  // add brand
  let brand = document.createElement('p');
  brand.classList.add('brand');
  brand.innerText = 'GéoCaptcha ⋅ IGN';
  dialogHeader.appendChild(brand);

  // add close button
  let buttonClose = document.createElement('button');
  buttonClose.type = 'button';
  buttonClose.classList.add('button-close');
  buttonClose.setAttribute('role', 'button');
  buttonClose.setAttribute('aria-label', 'Fermer');
  buttonClose.addEventListener('click', () => {
    dialog.classList.remove('open');
    dialog.ontransitionend = () => {
      dialog.close();
    };
  });

  let escText = document.createElement('span');
  escText.classList.add('button-close-esc');
  escText.innerText = 'ESC';
  buttonClose.appendChild(escText);

  let closeIcon = document.createElement('span');
  closeIcon.classList.add('button-close-icon');
  buttonClose.appendChild(closeIcon);

  dialogHeader.appendChild(buttonClose);

  // add verification
  let verification = document.createElement('div');
  verification.classList.add('verification');
  verification.setAttribute('aria-live', 'assertive');

  let verificationText = document.createElement('p');
  verificationText.classList.add('verification-text');
  verification.appendChild(verificationText);
  card.appendChild(verification);

  // click button (verify)
  buttonVerify.addEventListener('click', (evt) => {
    evt.preventDefault();

    // show verification screen
    verification.classList.add('verification-open');
    verificationText.innerText = TXTS.validationSubmit;

    // min delay (to let user know what happen)
    let start = Date.now();
    let minDelay = 500;

    //  verify captcha
    let verifyValue = null;
    if (CHALLENGE_TYPE === 'kingpin') {
      verifyValue = kingpin.createVerifyValue(kingpin.angle);
    }
    verifyCaptcha(verifyValue).then((result) => {
      let now = Date.now();
      let remainingTime = minDelay - (now - start);

      if (remainingTime > 0) {
        setTimeout(() => {
          handleResult(result);
        }, remainingTime);
      }
      else {
        handleResult(result);
      }
    });
  });

  function handleResult(result) {
    if (result) {
      verificationText.innerText = TXTS.validationSuccess;
      verification.classList.add('verification-valid');
      verification.classList.remove('verification-invalid');
      dialog.ontransitionend = (evt) => {
        if (dialog === evt.target) {
          validateCaptcha(opts);
          dialog.close();
        }
      };
      dialogWrapper.ontransitionend = (evt) => {
        if (dialogWrapper === evt.target) {
          dialog.classList.remove('open');
        }
      };
      setTimeout(() => {
        dialog.classList.add('valid');
      }, 1000);
    }
    else {
      verificationText.innerText = TXTS.validationFail;
      verification.classList.add('verification-invalid');
      verification.classList.remove('verification-valid');
      setTimeout(() => {
        // close verification
        verification.classList.remove('verification-open');
        verificationText.innerText = '';
        verification.classList.remove('verification-invalid');

        // create specific captcha
        createCaptchaByType(dialog);
      }, 1000);
    }
  }

  return dialog;
}

function createCaptchaByType(dialog) {
  let captcha = dialog.querySelector('.captcha');

  // remove
  captcha.innerText = '';

  // loader
  let loader = document.createElement('div');
  loader.classList.add('loader');
  captcha.appendChild(loader);

  // fetch new image
  fetch(`${API_CHALLENGE}?type=${CHALLENGE_TYPE}`)
    .then((response) => {
      return response.json();
    })
    .then((data) => {
      captchaToken = data.challengeId;
      return true;
    })
    .then(() => {
      // add images
      let image = new Image();
      image.crossOrigin = 'anonymous';
      image.src = `${API_CHALLENGE}/${captchaToken}`;
      image.onload = () => {
        let captchaBox = null;
        if (CHALLENGE_TYPE === 'kingpin') {
          captchaBox = kingpin.create(image, dialog);
        }
        // be sure to remove
        captcha.innerText = '';
        // append
        captcha.appendChild(captchaBox.captcha);
        // onAppend hook
        if (captchaBox.onAppend) {
          captchaBox.onAppend();
        }
      };
    });
}

function verifyCaptcha(verifyValue) {
  return fetch(`${API_CHALLENGE}/${captchaToken}/attempt?value=${verifyValue}`)
    .then((response) => {
      return response.json();
    })
    .then((data) => {
      return data.result;
    });
}

function validateCaptcha(opts) {
  if (opts?.form) {
    let form = opts.form;
    // add responses to form (only once for each input)
    let tokenResponse = form.querySelector('[name=geocaptchaToken]');
    if (!tokenResponse) {
      tokenResponse = document.createElement('input');
      tokenResponse.type = 'text';
      tokenResponse.name = 'geocaptchaToken';
      tokenResponse.hidden = true;
      form.appendChild(tokenResponse);
    }
    tokenResponse.value = captchaToken;

    // if already validated
    if (tokenResponse) {
      form.removeEventListener('submit', eventFn);
    }
  }
  // if callback, execute and pass token
  if (opts?.submit) {
    opts.submit(captchaToken);
  }
}
