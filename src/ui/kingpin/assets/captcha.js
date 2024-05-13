import { API_ENDPOINT } from 'env';

let geocaptchaButton = document.querySelector('[data-geocaptcha]');
if (!geocaptchaButton) {
  throw new Error('Attribut data-geocaptcha manquant');
}

// load CSS
let link = document.createElement('link');
link.rel = 'stylesheet';
link.href = `${API_ENDPOINT}/kingpin/assets/captcha.css`;
document.head.appendChild(link);

const challengeService = `${API_ENDPOINT}/api/v1/challenges`;
const challengeType = 'kingpin';
let captchaToken = null;

// what form ?
let form = geocaptchaButton.form;

// add event to related form
form.addEventListener('submit', (evt) => {
  evt.preventDefault();

  // launch geocaptcha
  let dialog = document.createElement('dialog');
  dialog.classList.add('geocaptcha');
  document.body.append(dialog);

  // add events
  // remove dialog when closed (esc key, validate captcha)
  dialog.addEventListener('close', () => {
    document.body.removeChild(dialog);
  });

  // add brand
  let brand = document.createElement('p');
  brand.classList.add('brand');
  brand.innerText = 'GéoCaptcha ⋅ IGN';
  dialog.appendChild(brand);

  // add card
  let card = document.createElement('div');
  card.classList.add('card');
  dialog.appendChild(card);

  // add a title
  let title = document.createElement('p');
  title.classList.add('title');
  title.innerText = 'Pivotez pour reconstituer la carte';
  card.appendChild(title);

  // add captcha box
  let captcha = document.createElement('div');
  captcha.classList.add('captcha--kingpin');
  card.appendChild(captcha);

  // add layers
  let layer1 = document.createElement('div');
  layer1.classList.add('layer', 'layer--base');
  captcha.appendChild(layer1);

  let layer2 = document.createElement('div');
  layer2.classList.add('layer', 'layer--stacked');
  let cropped = document.createElement('div');
  cropped.classList.add('cropped');
  layer2.appendChild(cropped);
  captcha.appendChild(layer2);

  // get challenge
  fetch(`${challengeService}?type=${challengeType}`)
    .then((response) => {
      return response.json();
    })
    .then((data) => {
      captchaToken = data.token;
      return true;
    })
    .then(() => {
      // add images
      const image = new Image();
      image.src = `${challengeService}/images/base?token=${captchaToken}`;
      image.onload = () => {
        // clone image
        const image2 = image.cloneNode();

        // remove drag event
        [image, image2].forEach((img) => {
          img.addEventListener('dragstart', (e) => {
            e.preventDefault();
          });
        });

        // add images
        layer1.appendChild(image);
        cropped.appendChild(image2);
      };
    });

  let startAngle = 0;
  let angle = 0;
  let bboxCenter = {};

  function getAngle() {
    return (
      (Math.atan2(bboxCenter.y - event.clientY, bboxCenter.x - event.clientX) *
        180) /
      Math.PI
    );
  }

  function move() {
    angle = (getAngle() - startAngle + 720) % 360;
    layer2.style.transform = `rotate(${angle}deg)`;
  }

  function down() {
    const bbox = captcha.getBoundingClientRect();
    bboxCenter = {
      x: bbox.left + bbox.width / 2,
      y: bbox.top + bbox.height / 2,
    };
    captcha.addEventListener('pointermove', move);
    startAngle = (getAngle() - angle + 720) % 360;
  }

  function up() {
    captcha.removeEventListener('pointermove', move);
  }

  // add grab
  const grab = document.createElement('div');
  grab.classList.add('grab');
  layer2.appendChild(grab);

  // events
  captcha.addEventListener('pointerdown', down);
  captcha.addEventListener('pointerup', up);
  // add button
  const button = document.createElement('button');
  button.classList.add('button');
  button.setAttribute('role', 'button');

  const buttonText = document.createElement('text');
  buttonText.classList.add('button-text');
  buttonText.innerText = 'Validez le captcha';
  button.appendChild(buttonText);

  const buttonSpinner = document.createElement('span');
  buttonSpinner.classList.add('button-spinner', 'visually-hidden');
  buttonSpinner.setAttribute('role', 'status');
  button.appendChild(buttonSpinner);

  const buttonContainer = document.createElement('div');
  buttonContainer.classList.add('button-container');
  buttonContainer.appendChild(button);
  card.appendChild(buttonContainer);

  // click
  button.addEventListener('click', (event) => {
    event.preventDefault(); // We don't want to submit this fake form
    validateCaptcha();
  });

  function validateCaptcha() {
    // add responses to form (only once for each input)
    let tokenResponse = document.querySelector('[name=geocaptchaToken]');
    if (!tokenResponse) {
      tokenResponse = document.createElement('input');
      tokenResponse.type = 'text';
      tokenResponse.name = 'geocaptchaToken';
      tokenResponse.hidden = true;
      form.appendChild(tokenResponse);
    }
    tokenResponse.value = captchaToken;

    let angleResponse = document.querySelector('[name=geocaptchaResponse]');
    if (!angleResponse) {
      angleResponse = document.createElement('input');
      angleResponse.type = 'text';
      angleResponse.name = 'geocaptchaResponse';
      angleResponse.hidden = true;
      form.appendChild(angleResponse);
    }
    angleResponse.value = btoa(JSON.stringify({ angle: Math.round(angle) }));

    dialog.close();
  }

  dialog.showModal();
});
