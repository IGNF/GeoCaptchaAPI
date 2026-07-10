/* global API_ENDPOINT CYPRESS_SHADOW_DOM */

import { kingpin } from './kingpin/kingpin';
import { a11y } from './a11y/a11y';
import honeypot from './mixins/honeypot';
import html from './mixins/html';
import inert from './mixins/inert';
import trapFocus from './mixins/trap-focus';
import { supportsWebP } from './mixins/supports';

const ERRORS = {
  network: 'Erreur de réseau',
  network400: 'Requête incorrecte',
  network500: 'Erreur serveur',
  networkImage: 'Image non disponible',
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
  a11ySwitchWhenError: 'Utiliser le captcha accessible',
};

const API_CHALLENGE = `${API_ENDPOINT}/challenge`;
const CHALLENGE_TYPE = 'kingpin';

// get global geoCaptcha
let geoCaptcha = window.geoCaptcha || null;

class GeoCaptcha {
  constructor(options = {}) {
    this.css = options.css || '';
    this.polyfill = options.polyfill || false;
    this.dsfr = options.dsfr || false;

    this.askForA11y = false;
    this.preventCloseDialog = false;

    this.captchaToken = null;

    if (!geoCaptcha) {
      throw new Error(ERRORS.libNotLoaded);
    }

    // overwrite global launch
    geoCaptcha.launch = this.launch.bind(this);

    // detect webp support
    supportsWebP().then((isWebpSupported) => {
      this.isWebpSupported = isWebpSupported;

      // then init GeoCaptchas
      // run awaiting launches
      for (let captcha of geoCaptcha.captchas) {
        geoCaptcha.launch(captcha);
      }
      // find «automatic» geocaptchas, and init them
      let buttons = document.querySelectorAll(`[data-geocaptcha]`);
      buttons.forEach(this.initialize.bind(this));
    });
  }

  launch(opts = {}) {
    // TODO: how to deal with already launched geocaptcha => handle by dev?
    this.opts = opts;
    let dialogGeoCaptcha = this.createGeoCaptcha();

    // polyfill
    if (this.polyfill) {
      this.polyfill.registerDialog(dialogGeoCaptcha);
    }

    dialogGeoCaptcha.showModal();
    dialogGeoCaptcha.classList.add('open');
  }

  initialize(button) {
    // what form ?
    let form = button.form;
    // add event
    this.eventFnBinded = this.eventFn.bind(this); // needed to removeEventListener later on
    form.addEventListener('submit', this.eventFnBinded);
    // store options
    // TODO: what if fn is not on window ?
    form._geoCaptchaSubmit = window[button.dataset.geocaptcha];
  }

  eventFn(evt) {
    // if already prevented, break = allow user to execute JS before captcha
    if (evt.defaultPrevented) {
      return false;
    }

    // prevent action
    evt.preventDefault();

    // launch geocaptcha
    let opts = { form: evt.target, submit: evt.target._geoCaptchaSubmit };
    this.launch(opts);
  }

  onCancelDialog(evt) {
    evt.preventDefault();

    // prevent close dialog
    if (!this.preventCloseDialog) {
      this.dialog.classList.remove('open');
      // if cancel callback specified by user
      let opts = this.opts;
      if (opts?.cancel) {
        // async execute (in case fn is failing)
        setTimeout(() => {
          opts.cancel();
        }, 0);
      }
      this.dialog.ontransitionend = () => {
        this.dialog.close();
      };
    }
  }

  createGeoCaptcha() {
    // add shadow dom
    let dialogShadowElement = html('div');
    document.body.appendChild(dialogShadowElement);

    let shadowRootMode = this.polyfill || (CYPRESS_SHADOW_DOM && CYPRESS_SHADOW_DOM === 'true') ? 'open' : 'closed';
    let dialogShadow = dialogShadowElement.attachShadow({ mode: shadowRootMode });

    // add styles
    let style = html('style');
    style.textContent = this.css;
    dialogShadow.appendChild(style);

    // the dialog
    this.dialog = html('dialog', ['geocaptcha'], {
      id: 'geocaptcha-modal',
      'aria-label': TXTS.dialogLabel,
    });
    dialogShadow.appendChild(this.dialog);

    // add events
    // when cancel (esc key)
    this.dialog.addEventListener('cancel', (evt) => this.onCancelDialog(evt));
    // when closed
    this.dialog.addEventListener('close', () => {
      document.body.removeChild(dialogShadowElement);
    });

    // add wrapper
    let dialogWrapper = html('div', ['geocaptcha-wrapper']);
    this.dialog.appendChild(dialogWrapper);

    // if dsfr, add theme
    if (this.dsfr) {
      let theme = document.documentElement.getAttribute('data-fr-theme') || 'light';
      dialogWrapper.setAttribute('data-fr-theme', theme);
    }

    // add header (brand + close button)
    let dialogHeader = html('div', ['header']);
    dialogWrapper.appendChild(dialogHeader);

    // add brand
    let brand = html('p', ['brand', 'fr-text--xs'], {}, TXTS.brandText);
    dialogHeader.appendChild(brand);

    // add close button
    let buttonClose = html('button', ['button', 'button-close', 'fr-btn', 'fr-btn--sm', 'fr-btn--close'], {
      type: 'button',
      autofocus: true,
      'aria-label': TXTS.closeButton,
    });
    buttonClose.addEventListener('click', (evt) => this.onCancelDialog(evt));

    let escText = html('span', ['button-close-esc'], {}, TXTS.closeButton);
    buttonClose.appendChild(escText);

    if (!this.dsfr) {
      let closeIcon = html('span', ['button-close-icon']);
      buttonClose.appendChild(closeIcon);
    }

    dialogHeader.appendChild(buttonClose);

    // close button is firstFocusableElement
    trapFocus.setFirstFocusableElement(buttonClose);

    // add card
    let card = html('div', ['card']);
    dialogWrapper.appendChild(card);

    // add a11y switcher
    let a11ySwitcher = html('p', ['a11y-switcher']);

    let linkA11y = html(
      'button',
      ['button', 'button-variant', 'button-a11y', 'fr-btn', 'fr-btn--tertiary-no-outline', 'fr-btn--sm', 'fr-text--xs'],
      {
        type: 'button',
      },
      TXTS.a11yLink,
    );

    // switch texts
    this.switchA11yTexts(linkA11y);

    linkA11y.addEventListener('click', () => {
      // remove focus
      linkA11y.blur();
      // then, create new captcha type
      this.askForA11y = !this.askForA11y;
      this.createCaptchaByType(true);

      // switch texts
      this.switchA11yTexts(linkA11y);
    });

    // append elements
    a11ySwitcher.appendChild(linkA11y);
    card.appendChild(a11ySwitcher);

    // add card inner
    let cardInner = html('div', ['card-inner']);
    card.appendChild(cardInner);

    // add form
    let form = html('form');
    cardInner.appendChild(form);

    // add a title
    let title = html('p', ['title'], {
      id: 'title-label',
    });
    form.appendChild(title);

    // add captcha box
    let captcha = html('div', ['captcha']);
    form.appendChild(captcha);

    // add buttons container
    let buttonContainer = html('div', ['button-container']);

    // left container
    let buttonLeftContainer = html('div');
    buttonContainer.appendChild(buttonLeftContainer);

    // add reload button
    let buttonReload = html(
      'button',
      ['button', 'button-icon', 'button-reload', 'fr-btn', 'fr-btn--tertiary-no-outline', 'fr-icon-refresh-line'],
      {
        type: 'button',
        title: TXTS.reloadButton,
      },
      TXTS.reloadButton,
    );
    buttonReload.addEventListener('click', () => {
      // when user click
      this.createCaptchaByType(true);
    });
    buttonLeftContainer.appendChild(buttonReload);

    // add verify button
    // this is a submit button
    let buttonVerify = html(
      'button',
      ['button', 'button-verify', 'fr-btn', 'fr-btn--primary'],
      {
        role: 'button',
        'aria-disabled': true,
      },
      TXTS.validationButton,
    );
    // disabled by default
    buttonVerify.onclick = (evt) => {
      if (buttonVerify.hasAttribute('aria-disabled')) {
        evt.preventDefault();
      }
    };
    buttonContainer.appendChild(buttonVerify);

    // button verify is last focusable element
    trapFocus.setLastFocusableElement(buttonVerify);

    form.appendChild(buttonContainer);

    // add verification
    let verification = html('div', ['verification']);

    let verificationText = html('div', ['verification-text']);
    verification.appendChild(verificationText);
    card.appendChild(verification);

    // click button (verify)
    form.addEventListener('submit', (evt) => {
      evt.preventDefault();

      // prevent dialog to be closed
      this.preventCloseDialog = true;

      // show verification screen
      verification.classList.add('verification-open');
      verification.setAttribute('role', 'status');
      verificationText.innerText = TXTS.validationSubmit;

      // min delay (to let user know what happen)
      let start = Date.now();
      let minDelay = 500;

      // create verify value
      let captchaType = this.getCaptchaType();
      let verifyValue = captchaType.createVerifyValue();

      // add honeypot verify value
      verifyValue = honeypot.createVerifyValue(verifyValue);

      // now, verify captcha
      this.verifyCaptcha(verifyValue).then((result) => {
        let now = Date.now();
        let remainingTime = minDelay - (now - start);

        if (remainingTime > 0) {
          setTimeout(() => {
            this.handleResult(result);
          }, remainingTime);
        }
        else {
          this.handleResult(result);
        }
      });
    });

    // create specific captcha
    this.createCaptchaByType();

    return this.dialog;
  }

  getElement(className) {
    return this.dialog.querySelector(`.${className}`);
  }

  handleResult(result) {
    let verification = this.getElement('verification');
    let verificationText = this.getElement('verification-text');
    let dialogWrapper = this.getElement('geocaptcha-wrapper');
    let buttonVerify = this.getElement('button-verify');
    let cardInner = this.getElement('card-inner');
    let a11ySwitcher = this.getElement('a11y-switcher');

    if (result) {
      verification.setAttribute('role', 'status');
      verification.classList.add('verification-valid');
      verification.classList.remove('verification-invalid');

      verificationText.innerText = TXTS.validationSuccess;
      verificationText.classList.add('fr-icon-checkbox-circle-fill');
      verificationText.classList.remove('fr-icon-close-circle-fill');

      this.dialog.ontransitionend = (evt) => {
        if (this.dialog === evt.target) {
          this.validateCaptcha();

          // dialog can be closed
          this.preventCloseDialog = false;

          this.dialog.close();
        }
      };
      dialogWrapper.ontransitionend = (evt) => {
        if (dialogWrapper === evt.target) {
          this.dialog.classList.remove('open');
        }
      };
      setTimeout(() => {
        this.dialog.classList.add('valid');
      }, 1500);
    }
    else {
      // dialog can be closed
      this.preventCloseDialog = false;

      verification.setAttribute('role', 'alert');
      verification.classList.add('verification-invalid');
      verification.classList.remove('verification-valid');

      verificationText.innerText = TXTS.validationFail;
      verificationText.classList.add('fr-icon-close-circle-fill');
      verificationText.classList.remove('fr-icon-checkbox-circle-fill');

      // create button to retry captcha
      let buttonContainer = html('div', ['button-container']);

      let buttonRetry = html(
        'button',
        ['button', 'button-invalid', 'fr-btn'],
        {
          type: 'button',
          title: TXTS.retryButton,
        },
        TXTS.retryButton,
      );
      buttonRetry.addEventListener('click', () => {
        // when user click
        // close verification
        verification.classList.remove('verification-open');
        verification.classList.remove('verification-invalid');
        verificationText.innerText = '';
        verificationText.classList.remove('fr-icon-checkbox-circle-fill', 'fr-icon-close-circle-fill');

        // create specific captcha
        this.createCaptchaByType(true);

        // deal with focus
        trapFocus.setLastFocusableElement(buttonVerify);
        inert.unset(cardInner, a11ySwitcher);
      });
      buttonContainer.appendChild(buttonRetry);
      verificationText.appendChild(buttonContainer);

      // deal with focus
      trapFocus.setLastFocusableElement(buttonRetry);
      inert.set(cardInner, a11ySwitcher);

      trapFocus.getLastFocusableElement().focus();
    }
  }

  switchA11yTexts(linkA11y) {
    if (!this.askForA11y) {
      linkA11y.innerText = TXTS.a11yLink;
    }
    else {
      linkA11y.innerText = TXTS.a11yGoBackLink;
    }
  }

  createCaptchaByType(forceFocus = false) {
    let title = this.dialog.querySelector('.title');
    let captcha = this.dialog.querySelector('.captcha');

    // disable button each time a new captcha is created
    let buttonVerify = this.dialog.querySelector('.button-verify');
    buttonVerify.setAttribute('aria-disabled', true);

    // remove
    captcha.innerText = '';

    // loader
    let loader = html('div', ['loader']);
    captcha.appendChild(loader);

    // get challenge/captcha type
    let challengeType = this.getChallengeType();
    let captchaType = this.getCaptchaType();

    // set title
    title.innerText = captchaType.title;

    // if type is not quiz and webp not supported = do not load image, but fail right now
    if (challengeType !== 'quiz' && !this.isWebpSupported) {
      this.onError(new Event('fake-error'));
    }
    else {
      // fetch data
      this.fetchAPI(`${API_CHALLENGE}?type=${challengeType}`).then((data) => {
        // get token
        this.captchaToken = data.challengeId;
        // fetch resource based on captcha type (text for quiz, images for kingpin)
        let resourceType = challengeType === 'quiz' ? 'json' : 'blob';
        this.fetchAPI(`${API_CHALLENGE}/${this.captchaToken}`, resourceType).then((response) =>
          this.onResponse(response, forceFocus),
        );
      });
    }
  }

  onResponse(response, forceFocus) {
    let captchaType = this.getCaptchaType();
    let captcha = this.dialog.querySelector('.captcha');
    let buttonVerify = this.dialog.querySelector('.button-verify');

    // create specific captcha
    let captchaBox = captchaType.create(response, this.dialog);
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
    buttonVerify.removeAttribute('aria-disabled');
  }

  getChallengeType() {
    let challengeType = CHALLENGE_TYPE;
    if (this.askForA11y) {
      challengeType = 'quiz';
    }
    return challengeType;
  }

  getCaptchaType() {
    let challengeType = this.getChallengeType();
    let captchaType = null;
    if (challengeType === 'quiz') {
      captchaType = a11y;
    }
    else if (challengeType === 'kingpin') {
      captchaType = kingpin;
    }
    return captchaType;
  }

  verifyCaptcha(verifyValue) {
    return this.fetchAPI(`${API_CHALLENGE}/${this.captchaToken}/attempt?value=${verifyValue}`).then((data) => {
      return data.result;
    });
  }

  validateCaptcha() {
    let opts = this.opts;
    if (opts?.form) {
      let form = opts.form;
      // add responses to form (only once for each input)
      let tokenResponse = form.querySelector('[name=geocaptchaToken]');
      if (!tokenResponse) {
        tokenResponse = html('input', [], {
          type: 'hidden',
          name: 'geocaptchaToken',
        });
        form.appendChild(tokenResponse);
      }
      tokenResponse.value = this.captchaToken;

      // if already validated
      if (tokenResponse) {
        form.removeEventListener('submit', this.eventFnBinded);
      }
    }
    // if callback, execute and pass token
    if (opts?.submit) {
      // async execute
      // (in case submit fn is failing)
      setTimeout(() => {
        opts.submit(this.captchaToken);
      }, 0);
    }
  }

  onError(err) {
    // error element
    let error = html('div', ['error'], { role: 'alert' });

    // error title
    let errorTitle = html('p', ['error-title']);
    error.appendChild(errorTitle);

    // error context
    let errorContext = html('p', ['error-context']);
    error.appendChild(errorContext);

    let captcha = this.dialog.querySelector('.captcha');
    captcha.innerText = '';
    captcha.appendChild(error);

    // close verification (can be open if error occurs when verif is started)
    let verification = this.dialog.querySelector('.verification');
    let verificationText = this.dialog.querySelector('.verification-text');
    if (verification) {
      verification.classList.remove('verification-open', 'verification-valid', 'verification-invalid');
      verification.removeAttribute('role');
    }
    if (verificationText) {
      verificationText.innerText = '';
      verificationText.classList.remove('fr-icon-checkbox-circle-fill', 'fr-icon-close-circle-fill');
    }

    // err:
    // instanceof Error (Network error with fetch)
    // instanceof Response (Network OK, but status >= 400)
    // instanceof Event (image error)

    // build error text/context (based on actual error)
    let errorTitleText = ERRORS.network;
    let errorContextText = err;

    // response status >= 400
    if (err instanceof Response) {
      if (err.status >= 400) {
        errorTitleText = ERRORS.network400;
      }
      if (err.status >= 500) {
        errorTitleText = ERRORS.network500;
      }
      // get specific message
      err.json().then((json) => {
        errorContext.innerText = `Error ${err.status}: ${json.msg}`;
      });
    }

    // image error
    if (err instanceof Event) {
      errorTitleText = ERRORS.networkImage;
      errorContextText = '';

      this.onImageError();
    }

    errorTitle.innerText = errorTitleText;
    errorContext.innerText = errorContextText;
  }

  onImageError() {
    // suggest user to use quiz
    let linkA11y = html(
      'button',
      ['button', 'button-variant'],
      {
        type: 'button',
      },
      TXTS.a11ySwitchWhenError,
    );
    linkA11y.addEventListener('click', () => {
      // remove focus
      linkA11y.blur();
      // then, create new captcha type
      this.askForA11y = true;
      this.createCaptchaByType(true);

      // switch texts
      this.switchA11yTexts(this.dialog.querySelector('.button-a11y'));
    });
    this.dialog.querySelector('.error').appendChild(linkA11y);
  }

  fetchAPI(url, mode = 'json') {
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
        if (mode === 'json') {
          return response.json();
        }
        if (mode === 'blob') {
          return response.blob();
        }
      })
      .catch((err) => {
        this.onError(err);
        return Promise.reject(err);
      });
  }
}

export default GeoCaptcha;
