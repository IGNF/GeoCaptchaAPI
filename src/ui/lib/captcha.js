/* global API_ENDPOINT */

import dialogPolyfill from 'dialog-polyfill';
import { kingpin } from './kingpin/kingpin';
import { a11y } from './a11y/a11y';
import honeypot from './mixins/honeypot';

import css from './captcha.css';

const API_CHALLENGE = `${API_ENDPOINT}/challenge`;
const CHALLENGE_TYPE = 'kingpin';
let askForA11y = false;

let captchaToken = null;
// the dialog
let dialog = null;
let firstFocusableElement = null;
let lastFocusableElement = null;

const ERRORS = {
  network: 'Erreur de réseau',
  network400: 'Requête incorrecte',
  network500: 'Erreur serveur',
  libNotLoaded: 'Ce fichier ne doit pas être chargé directement',
};

const TXTS = {
  dialogLabel: 'GéoCaptcha accessible',
  brandText: 'GéoCaptcha ⋅ IGN',
  closeButton: 'Fermer',
  validationButton: 'Valider',
  validationSubmit: 'En cours de vérification…',
  validationSuccess: 'Vérification réussie',
  validationFail: 'Vérification échouée',
  reloadButton: 'Demandez un nouveau captcha',
  retryButton: 'Réessayez',
  a11yLink: 'J’ai besoin d’un captcha accessible',
  a11yGoBackLink: 'Retour au captcha visuel',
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
  dialog = document.createElement('dialog');
  dialog.classList.add('geocaptcha');
  //dialog.setAttribute('tabindex', -1);
  dialog.setAttribute('aria-label', TXTS.dialogLabel);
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

  // add header (brand + close button)
  let dialogHeader = document.createElement('div');
  dialogHeader.classList.add('header');
  dialogWrapper.appendChild(dialogHeader);

  // add brand
  let brand = document.createElement('p');
  brand.classList.add('brand');
  brand.innerText = TXTS.brandText;
  dialogHeader.appendChild(brand);

  // add close button
  let buttonClose = document.createElement('button');
  buttonClose.type = 'button';
  buttonClose.classList.add('button-close');
  buttonClose.setAttribute('autofocus', true);
  buttonClose.setAttribute('aria-label', 'Fermer');
  buttonClose.addEventListener('click', () => {
    dialog.classList.remove('open');
    dialog.ontransitionend = () => {
      dialog.close();
    };
  });

  let escText = document.createElement('span');
  escText.classList.add('button-close-esc');
  escText.innerText = TXTS.closeButton;
  buttonClose.appendChild(escText);

  let closeIcon = document.createElement('span');
  closeIcon.classList.add('button-close-icon');
  buttonClose.appendChild(closeIcon);

  dialogHeader.appendChild(buttonClose);

  // close button is firstFocusableElement
  firstFocusableElement = buttonClose;
  // if tab+shift key, set focus to lastFocusableElement
  firstFocusableElement.onkeydown = (evt) => {
    if (evt.keyCode === 9 && evt.shiftKey) {
      evt.preventDefault();
      lastFocusableElement.focus();
    }
  };

  // add card
  let card = document.createElement('div');
  card.classList.add('card');
  dialogWrapper.appendChild(card);

  // add a11y switcher
  let a11ySwitcher = document.createElement('p');
  a11ySwitcher.classList.add('a11y-switcher');

  let linkA11y = document.createElement('button');
  linkA11y.type = 'button';
  linkA11y.innerText = TXTS.a11yLink;

  function switchA11yTexts() {
    if (!askForA11y) {
      linkA11y.innerText = TXTS.a11yLink;
    }
    else {
      linkA11y.innerText = TXTS.a11yGoBackLink;
    }
  }

  // switch texts
  switchA11yTexts();

  linkA11y.addEventListener('click', () => {
    // remove focus
    linkA11y.blur();
    // then, create new captcha type
    askForA11y = !askForA11y;
    createCaptchaByType(dialog, true);

    // switch texts
    switchA11yTexts();
  });

  // append elements
  a11ySwitcher.appendChild(linkA11y);
  card.appendChild(a11ySwitcher);

  // add card inner
  let cardInner = document.createElement('div');
  cardInner.classList.add('card-inner');
  card.appendChild(cardInner);

  // add form
  let form = document.createElement('form');
  cardInner.appendChild(form);

  // add a title
  let title = document.createElement('p');
  title.classList.add('title');
  title.id = 'title-label';
  form.appendChild(title);

  // add captcha box
  let captcha = document.createElement('div');
  captcha.classList.add('captcha');
  form.appendChild(captcha);
  // prevent unwanted gesture (on mobile)
  captcha.addEventListener('touchstart', (evt) => {
    evt.preventDefault();
  });

  // add buttons container
  let buttonContainer = document.createElement('div');
  buttonContainer.classList.add('button-container');

  // left container
  let buttonLeftContainer = document.createElement('div');
  buttonContainer.appendChild(buttonLeftContainer);

  // add reload button
  let buttonReload = document.createElement('button');
  buttonReload.type = 'button';
  buttonReload.classList.add('button', 'button-icon', 'button-reload');
  buttonReload.innerText = TXTS.reloadButton;
  buttonReload.title = TXTS.reloadButton;
  buttonReload.addEventListener('click', () => {
    // when user click
    createCaptchaByType(dialog, true);
  });
  buttonLeftContainer.appendChild(buttonReload);

  // add verify button
  let buttonVerify = document.createElement('button');
  buttonVerify.classList.add('button', 'button-verify');
  buttonVerify.innerText = TXTS.validationButton;
  buttonVerify.setAttribute('role', 'button');
  // disabled by default
  buttonVerify.disabled = true;
  buttonContainer.appendChild(buttonVerify);

  // button verify is last focusable element
  // we need to trap focus inside dialog
  lastFocusableElement = buttonVerify;
  lastFocusableElement.onkeydown = (evt) => {
    if (evt.keyCode === 9 && !evt.shiftKey && firstFocusableElement) {
      evt.preventDefault();
      firstFocusableElement.focus();
    }
  };

  form.appendChild(buttonContainer);

  // add verification
  let verification = document.createElement('div');
  verification.classList.add('verification');
  verification.setAttribute('aria-live', 'assertive');

  let verificationText = document.createElement('div');
  verificationText.classList.add('verification-text');
  verification.appendChild(verificationText);
  card.appendChild(verification);

  // click button (verify)
  form.addEventListener('submit', (evt) => {
    evt.preventDefault();

    // show verification screen
    verification.classList.add('verification-open');
    verificationText.innerText = TXTS.validationSubmit;

    // min delay (to let user know what happen)
    let start = Date.now();
    let minDelay = 500;

    // create verify value
    let captchaType = getCaptchaType();
    let verifyValue = captchaType.createVerifyValue();

    // add honeypot verify value
    verifyValue = honeypot.createVerifyValue(verifyValue);

    // now, verify captcha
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

  // create specific captcha
  createCaptchaByType(dialog);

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
      }, 1500);
    }
    else {
      verificationText.innerText = TXTS.validationFail;
      verification.classList.add('verification-invalid');
      verification.classList.remove('verification-valid');

      // create button to retry captcha
      let buttonContainer = document.createElement('div');
      buttonContainer.classList.add('button-container');

      let buttonRetry = document.createElement('button');
      buttonRetry.type = 'button';
      buttonRetry.classList.add('button', 'button-invalid');
      buttonRetry.innerText = TXTS.retryButton;
      buttonRetry.title = TXTS.retryButton;
      buttonRetry.addEventListener('click', () => {
        // when user click
        // close verification
        verification.classList.remove('verification-open');
        verificationText.innerText = '';
        verification.classList.remove('verification-invalid');

        // create specific captcha
        createCaptchaByType(dialog, true);

        cardInner.removeAttribute('inert');
        a11ySwitcher.removeAttribute('inert');

        lastFocusableElement = buttonVerify;
        lastFocusableElement.onkeydown = (evt) => {
          if (evt.keyCode === 9 && !evt.shiftKey && firstFocusableElement) {
            evt.preventDefault();
            firstFocusableElement.focus();
          }
        };
      });
      buttonContainer.appendChild(buttonRetry);
      verificationText.appendChild(buttonContainer);


      lastFocusableElement = buttonRetry;
      lastFocusableElement.onkeydown = (evt) => {
        if (evt.keyCode === 9 && !evt.shiftKey && firstFocusableElement) {
          evt.preventDefault();
          firstFocusableElement.focus();
        }
      };
      cardInner.setAttribute('inert', true);
      a11ySwitcher.setAttribute('inert', true);

      lastFocusableElement.focus();
    }
  }

  return dialog;
}

function createCaptchaByType(dialog, forceFocus = false) {
  let title = dialog.querySelector('.title');
  let captcha = dialog.querySelector('.captcha');

  // disable button each time a new captcha is created
  let buttonVerify = dialog.querySelector('.button-verify');
  buttonVerify.disabled = true;

  // remove
  captcha.innerText = '';

  // loader
  let loader = document.createElement('div');
  loader.classList.add('loader');
  captcha.appendChild(loader);

  // get challenge/captcha type
  let challengeType = getChallengeType();
  let captchaType = getCaptchaType();

  // set title
  title.innerText = captchaType.title;

  // fetch data
  fetchAPI(`${API_CHALLENGE}?type=${challengeType}`).then((data) => {
    // get token
    captchaToken = data.challengeId;
    // fetch resource based on captcha type (text for quiz, images for kingpin)
    if (challengeType === 'quiz') {
      fetchAPI(`${API_CHALLENGE}/${captchaToken}`).then(onResponse);
    }
    else if (challengeType === 'kingpin') {
      let image = new Image();
      image.crossOrigin = 'anonymous';
      image.src = `${API_CHALLENGE}/${captchaToken}`;
      image.onload = () => onResponse(image);
    }
  });

  function onResponse(response) {
    // create specific captcha
    let captchaBox = captchaType.create(response, dialog);
    // be sure to remove
    captcha.innerText = '';
    // append
    captcha.appendChild(captchaBox.captcha);

    //focusable element?
    if (forceFocus && captchaBox.focusableElement) {
      // focus element
      captchaBox.focusableElement.focus();
    }
    honeypot.create(captchaBox.captcha);
    // if ok, enable button
    buttonVerify.disabled = false;
  }
}

function getChallengeType() {
  let challengeType = CHALLENGE_TYPE;
  if (askForA11y) {
    challengeType = 'quiz';
  }
  return challengeType;
}

function getCaptchaType() {
  let challengeType = getChallengeType();
  let captchaType = null;
  if (challengeType === 'quiz') {
    captchaType = a11y;
  }
  else if (challengeType === 'kingpin') {
    captchaType = kingpin;
  }
  return captchaType;
}

function verifyCaptcha(verifyValue) {
  return fetchAPI(
    `${API_CHALLENGE}/${captchaToken}/attempt?value=${verifyValue}`,
  ).then((data) => {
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

function fetchAPI(url) {
  return fetch(url)
    .then((response) => {
      if (response?.ok) {
        return Promise.resolve(response);
      }
      else {
        return Promise.reject(response);
      }
    })
    .then((response) => {
      return response.json();
    })
    .catch((err) => {
      // err:
      // instanceof Error (Network error with fetch)
      // instanceof Response (Network OK, but status >= 400)

      // error
      let error = document.createElement('div');
      error.classList.add('error');

      // error title
      let errorTitle = document.createElement('p');
      errorTitle.classList.add('error-title');
      errorTitle.setAttribute('aria-live', 'assertive');
      error.appendChild(errorTitle);

      // error context
      let errorContext = document.createElement('p');
      errorContext.classList.add('error-context');
      error.appendChild(errorContext);

      // build error text/context (based on actual error)
      let errorTitleText = ERRORS.network;
      let errorContextText = err;

      if (err instanceof Response) {
        if (err.status >= 400) {
          errorTitleText = ERRORS.network400;
        }
        if (err.status >= 500) {
          errorTitleText = ERRORS.network500;
        }
      }

      errorTitle.innerText = errorTitleText;
      errorContext.innerText = errorContextText;

      // get specific message
      if (err instanceof Response) {
        err.json().then((json) => {
          errorContext.innerText = `Error ${err.status}: ${json.msg}`;
        });
      }

      let captcha = dialog.querySelector('.captcha');
      captcha.innerText = '';
      captcha.appendChild(error);

      return Promise.reject(err);
    });
}
