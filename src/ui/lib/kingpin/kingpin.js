let kingpin = {
  title: 'Pivotez pour reconstituer la carte',
  angle: 0,
  create,
  createVerifyValue,
};

function create(image, dialog) {
function create(image, dialog) {
  // add captcha
  let captcha = document.createElement('div');
  captcha.classList.add('captcha-kingpin');

  // add "hidden" input range
  let inputGrab = document.createElement('input');
  inputGrab.classList.add('input-hidden');
  inputGrab.type = 'range';
  // from -360 to 360 (allow user to turn full circle in both directions)
  inputGrab.min = -360;
  inputGrab.max = 360;
  inputGrab.value = 0;
  // a11y
  inputGrab.setAttribute('aria-label', kingpin.title);
  // a11y
  inputGrab.setAttribute('aria-label', kingpin.title);
  captcha.appendChild(inputGrab);

  // events
  inputGrab.addEventListener('input', () => {
    angle = Number(inputGrab.value);

    // angle is from -360 to 360
    if (angle < 0) {
      angle = 360 + angle;
    }

    applyAngle(angle);
  });

  // add layers
  let layer1 = document.createElement('div');
  layer1.classList.add('layer', 'layer-base');
  captcha.appendChild(layer1);

  let layer2 = document.createElement('div');
  layer2.classList.add('layer', 'layer-stacked');
  let cropped = document.createElement('div');
  cropped.classList.add('cropped');
  layer2.appendChild(cropped);
  captcha.appendChild(layer2);

  // set image as background
  // first, convert image to data-url (no more http request)
  let canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  canvas.getContext('2d').drawImage(image, 0, 0);
  let dataUrl = canvas.toDataURL();
  // set backgrounds
  layer1.style.backgroundImage = `url(${dataUrl})`;
  cropped.style.backgroundImage = `url(${dataUrl})`;

  // build interaction
  let startAngle = 0;
  let angle = 0;
  kingpin.angle = 0;
  let bboxCenter = {};

  function getAngle(evt) {
    return -(
      (Math.atan2(bboxCenter.y - evt.clientY, bboxCenter.x - evt.clientX) *
        180) /
      Math.PI
    );
  }

  function move(evt) {
    angle = (getAngle(evt) - startAngle + 720) % 360;
    applyAngle(angle, true);
  }

  function down(evt) {
    let bbox = captcha.getBoundingClientRect();
    bboxCenter = {
      x: bbox.left + bbox.width / 2,
      y: bbox.top + bbox.height / 2,
    };
    dialog.addEventListener('pointermove', move);
    dialog.addEventListener('pointermove', move);
    startAngle = (getAngle(evt) - angle + 720) % 360;
  }

  function stopEvents() {
    dialog.removeEventListener('pointermove', move);
    dialog.removeEventListener('pointerdown', down);
    dialog.removeEventListener('pointerup', stopEvents);

    dialog.classList.remove('start-events');
  function stopEvents() {
    dialog.removeEventListener('pointermove', move);
    dialog.removeEventListener('pointerdown', down);
    dialog.removeEventListener('pointerup', stopEvents);

    dialog.classList.remove('start-events');
  }

  function applyAngle(angle, fromGrab) {
    // set angle for kingpin
    kingpin.angle = angle;
    // transform layer
    layer2.style.transform = `rotate(-${angle}deg)`;

    // sync angle if using grab
    if (fromGrab) {
      inputGrab.value = angle;
    }
  }

  // add grab
  let grab = document.createElement('div');
  grab.classList.add('grab');
  layer2.appendChild(grab);

  // events
  layer2.addEventListener('pointerdown', startEvents);

  function startEvents() {
    dialog.addEventListener('pointerdown', down);
    dialog.addEventListener('pointerup', stopEvents);

    dialog.classList.add('start-events');
  }

  return {
    captcha,
    onAppend() {
      // set focus on input
      inputGrab.focus();
    },
  };
}

function createVerifyValue(angle) {
  return btoa(
    JSON.stringify({
      angle: Math.round(Math.abs(angle - 360)),
    }),
  );
}

export { kingpin };
