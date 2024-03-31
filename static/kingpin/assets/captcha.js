/* eslint strict: ["error", "global"] */
/* global svc */

'use strict';

const challengeService = `${svc}/api/v1/challenges`;
const challengeType = 'kingpin';
let captchaToken = null;

// eslint-disable-next-line no-unused-vars
function callback(dialog) {
  // add specific class
  dialog.classList.add('geocaptcha');

  // add a title
  const title = document.createElement('p');
  title.classList.add('title');
  title.innerText = 'Pivotez pour reconstituer la carte';
  dialog.appendChild(title);

  // add captcha box
  const captcha = document.createElement('div');
  captcha.classList.add('captcha--kingpin');
  dialog.appendChild(captcha);

  // add layers
  const layer1 = document.createElement('div');
  layer1.classList.add('layer', 'layer--base');
  captcha.appendChild(layer1);

  const layer2 = document.createElement('div');
  layer2.classList.add('layer', 'layer--stacked');
  const cropped = document.createElement('div');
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
  dialog.appendChild(buttonContainer);

  function validateCaptcha() {
    const parent = dialog.parentElement;
    while (parent.firstChild) {
      parent.removeChild(parent.firstChild);
    }
    // add response to form
    const tokenResponse = document.createElement('input');
    tokenResponse.type = 'text';
    tokenResponse.name = 'geocaptchaToken';
    tokenResponse.value = captchaToken;
    tokenResponse.hidden = true;
    parent.appendChild(tokenResponse);

    const angleResponse = document.createElement('input');
    angleResponse.type = 'text';
    angleResponse.name = 'geocaptchaResponse';
    //angleResponse.value = JSON.stringify({ angle: Math.round(angle) });
    angleResponse.value = btoa(JSON.stringify({ angle: Math.round(angle) }));
    angleResponse.hidden = true;
    parent.appendChild(angleResponse);

    dialog.close();
  }

  // click
  button.addEventListener('click', (event) => {
    event.preventDefault(); // We don't want to submit this fake form
    validateCaptcha();
  });
}
