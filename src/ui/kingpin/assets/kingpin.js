let kingpin = {
  title: 'Pivotez pour reconstituez la carte',
  angle: 0,
  create,
  createVerifyValue,
};

function create(image) {
  // add captcha
  let captcha = document.createElement('div');
  captcha.classList.add('captcha-kingpin');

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

  // clone image
  let image2 = image.cloneNode();

  // remove drag event
  [image, image2].forEach((img) => {
    img.addEventListener('dragstart', (e) => {
      e.preventDefault();
    });
  });

  // add images
  layer1.appendChild(image);
  cropped.appendChild(image2);

  // build interaction
  let startAngle = 0;
  let angle = 0;
  kingpin.angle = 0;
  let bboxCenter = {};

  function getAngle(evt) {
    return (
      (Math.atan2(bboxCenter.y - evt.clientY, bboxCenter.x - evt.clientX) *
        180) /
      Math.PI
    );
  }

  function move(evt) {
    angle = (getAngle(evt) - startAngle + 720) % 360;
    layer2.style.transform = `rotate(${angle}deg)`;
  }

  function down(evt) {
    let bbox = captcha.getBoundingClientRect();
    bboxCenter = {
      x: bbox.left + bbox.width / 2,
      y: bbox.top + bbox.height / 2,
    };
    captcha.addEventListener('pointermove', move);
    startAngle = (getAngle(evt) - angle + 720) % 360;
  }

  function up() {
    kingpin.angle = angle;
    captcha.removeEventListener('pointermove', move);
  }

  // add grab
  let grab = document.createElement('div');
  grab.classList.add('grab');
  layer2.appendChild(grab);

  // events
  captcha.addEventListener('pointerdown', down);
  captcha.addEventListener('pointerup', up);

  return captcha;
}

function createVerifyValue(angle) {
  return btoa(
    JSON.stringify({
      angle: Math.round(angle),
    }),
  );
}

export { kingpin };
