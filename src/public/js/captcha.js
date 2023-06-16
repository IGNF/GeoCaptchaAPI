//const captchaService = 'http://127.0.0.1:3000/api/v1/challenges';
const captchaService = `${process.env.API_ENDPOINT}/api/v1/challenges`;
let currentCaptcha = false;
let piece = null;
let startPosition = { x: 0, y: 0 };
let currentPosition = { x: 0, y: 0, r: 0 };
const distancePosition = { x: 0, y: 0, r: 0 };
let isMouseDown = false;
let needForRAF = true;
const canvasSize = 400;
const tileSize = 200;
const gridSize = 50;
const chunks = {
  p1: ['abc', 'def', 'ghi', 'jkl'],
  p2: ['mno', 'pqr', 'stu', 'vwx'],
  p3: ['ABC', 'DEF', 'GHI', 'JLK'],
  p4: ['MNO', 'PQR', 'STU', 'VWX'],
};

let captchaToken = null;
let userToken = null;

function getPosition() {
  // console.log(piece)
  let transform = getComputedStyle(piece, null).getPropertyValue('transform');
  transform = transform.split('(')[1];
  transform = transform.split(')')[0];
  transform = transform.split(',');
  const translateX = (+transform[4]);
  const translateY = (+transform[5]);
  const angle = Math.round(Math.atan2(+transform[1], +transform[0]) * (180 / Math.PI));
  // console.log({x:translateX,y:translateY,r:angle})

  return { x: translateX, y: translateY, r: angle };
}

function getElementPosition(elem) {
  // console.log(piece)
  let transform = getComputedStyle(elem, null).getPropertyValue('transform');
  transform = transform.split('(')[1];
  transform = transform.split(')')[0];
  transform = transform.split(',');
  const translateX = (+transform[4]);
  const translateY = (+transform[5]);
  const angle = Math.round(Math.atan2(+transform[1], +transform[0]) * (180 / Math.PI));
  // console.log({ x: translateX, y: translateY, r: angle });

  return { x: translateX, y: translateY, r: angle };
}

function startDrag(e) {
  const captcha = document.getElementById('captcha');
  e.preventDefault();
  console.log('StartDrag');
  piece = e.target;
  isMouseDown = true;

  if (e.type === 'touchstart') {
    if (e.changedTouches.length > 0) {
      startPosition = { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
    }
    else if (e.touches.length > 0) {
      startPosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
    else {
      startPosition = { x: 0, y: 0 };
    }
  }
  else {
    startPosition = { x: e.clientX, y: e.clientY };
  }

  currentPosition = getPosition();

  captcha.onmouseup = stopDrag;
  captcha.onmousemove = elementDrag;

  captcha.ontouchend = stopDrag;
  captcha.ontouchcancel = stopDrag;
  captcha.ontouchmove = elementDrag;
}

function update() {
  needForRAF = true;
  if (piece) {
    piece.style.transform = `translate(${distancePosition.x}px,${distancePosition.y}px) rotate(${distancePosition.r}deg)`;
  }
}

function elementDrag(e) {
  e.preventDefault();
  // console.log("Dragging...")
  let newPosition = null;
  if (e.type === 'touchmove') {
    if (e.changedTouches.length > 0) {
      newPosition = { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
    }
    else if (e.touches.length > 0) {
      newPosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
    else {
      newPosition = { x: 0, y: 0 };
    }
  }
  else {
    newPosition = { x: e.clientX, y: e.clientY };
  }

  distancePosition.x = Math.max(
    0,
    Math.min((newPosition.x - startPosition.x) + currentPosition.x, canvasSize - tileSize)
  );
  distancePosition.y = Math.max(
    0,
    Math.min((newPosition.y - startPosition.y) + currentPosition.y, canvasSize - tileSize)
  );
  distancePosition.r = currentPosition.r;

  if (needForRAF && isMouseDown) {
    needForRAF = false;
    requestAnimationFrame(update);
  }
}

function rot(arr, n) {
  let i = 0;
  while (i < n) {
    arr.push(arr.shift());
    i += 1;
  }
  // return arr
}

function stopDrag(e) {
  e.preventDefault();
  // console.log('StopDrag');
  let newPosition = null;
  if (e.type === 'touchend') {
    if (e.changedTouches.length > 0) {
      newPosition = { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
    }
    else if (e.touches.length > 0) {
      newPosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
    else {
      newPosition = { x: 0, y: 0 };
    }
  }
  else {
    newPosition = { x: e.clientX, y: e.clientY };
  }

  distancePosition.x = Math.max(
    0,
    Math.min((newPosition.x - startPosition.x) + currentPosition.x, canvasSize - tileSize)
  );
  distancePosition.y = Math.max(
    0,
    Math.min((newPosition.y - startPosition.y) + currentPosition.y, canvasSize - tileSize)
  );
  distancePosition.r = currentPosition.r;

  const dx = currentPosition.x - distancePosition.x;
  const dy = currentPosition.y - distancePosition.y;

  distancePosition.x = Math.floor((distancePosition.x + (gridSize / 2)) / gridSize) * gridSize;
  distancePosition.y = Math.floor((distancePosition.y + (gridSize / 2)) / gridSize) * gridSize;
  // console.log(`${dx}/${dy}`);
  if (dx === 0 && dy === 0) {
    distancePosition.r = (currentPosition.r + 90) % 360;
    rot(chunks[piece.id], 1);
  }
  piece.style.transform = `translate(${distancePosition.x}px,${distancePosition.y}px) rotate(${distancePosition.r}deg)`;

  isMouseDown = false;
  piece = null;
  const captcha = document.getElementById('captcha');
  captcha.onmouseup = null;
  captcha.onmousemove = null;
  captcha.ontouchend = null;
  captcha.ontouchcancel = null;
  captcha.ontouchmove = null;

  // console.log(chunks)
}

function randomPos() {
  const x = Math.floor(Math.random() * (canvasSize - tileSize));
  const y = Math.floor(Math.random() * (canvasSize - tileSize));
  const r = Math.floor(Math.random() * 4) * 90;
  // return { x: x, y: y, r: r }
  return { x, y, r };
}

function valideCaptcha(e) {
  e.preventDefault();

  const ctx = e.target.id; // b1, b2, b3

  const puzzle = { 
    p1: { position: null, rotation: null },
    p2: { position: null, rotation: null },
    p3: { position: null, rotation: null },
    p4: { position: null, rotation: null },
  };

  ['p1', 'p2', 'p3', 'p4'].forEach((p) => {
    const elem = document.getElementById(p);
    const pos = getElementPosition(elem);
    if (pos.x === 0) {
      if (pos.y === 0) {
        puzzle[p].position = 1;
      }
      else if (pos.y === 200) {
        puzzle[p].position = 3;
      }
    }
    else if (pos.x === 200) {
      if (pos.y === 0) {
        puzzle[p].position = 2;
      }
      else if (pos.y === 200) {
        puzzle[p].position = 4;
      }
    }

    switch (pos.r) {
      case 0:
        puzzle[p].rotation = 0;
        break;
      case 90:
        puzzle[p].rotation = 1;
        break;
      case 180:
        puzzle[p].rotation = 2;
        break;
      case -90:
        puzzle[p].rotation = 3;
        break;
      default:
        puzzle[p].rotation = null;
    }
  });

  /*
  const pieces = document.querySelectorAll('.draggable');
  const resultArray = [];
  pieces.forEach((p) => {
    piece = p;
    resultArray.push({ piece: p.id, position: getPosition() });
  });
  resultArray.sort((a, b) => {
    const result = ((a.position.y * 1000) + a.position.x) - ((b.position.y * 1000) + b.position.x);
    return result;
  });
  console.log(resultArray);
  let hash = '';
  resultArray.forEach((r) => {
    for (let i = 0; i < 4; i += 1) {
      hash += chunks[r.piece][i];
    }
  });
  console.log(hash);
  if (hash === 'abcdefghijklmnopqrstuvwxABCDEFGHIJLKMNOPQRSTUVWX') {
    alert('BRAVO !! It seem that you are Human');
  }
  else {
    alert('You are not Human!');
  }
  */

  // PUT challenge : let's see...
  const challenge = {
    puzzle,
    ctx,
  };

  const url = `${captchaService}?token=${captchaToken}`;

  const options = {
    method: 'PUT', // *GET, POST, PUT, DELETE, etc.
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(challenge),
  };

  const captcha = document.getElementById('captcha');
  captcha.replaceChildren();
  const info = document.createElement('h4');
  captcha.appendChild(info);
  currentCaptcha = false;
  captchaToken = null;

  fetch(url, options)
    .then((response) => {
      if (response.status === 200) {
        info.textContent = 'Captcha résolu';
      }
      else {
        info.textContent = 'Echec du Captcha';
      }
      return response.json();
    })
    .catch((error) => console.log(error));
}

function loadEvents() {
  // console.log('load');
  // const captcha = document.getElementById('captcha');

  const pieces = document.querySelectorAll('.draggable');
  pieces.forEach((p) => {
    const startPoint = randomPos();
    // Attention, lors du VRAI Captcha, les Hash arriveront dasn
    // l'ordre correpondant à l'orientation initiale de l'imagette !
    rot(chunks[p.id], (startPoint.r / 90));
    p.style.transform = `translate(${startPoint.x}px,${startPoint.y}px) rotate(${startPoint.r}deg)`;
    p.onmousedown = startDrag;
    p.ontouchstart = startDrag;
  });

  const buttons = document.querySelectorAll('.mapButton');
  buttons.forEach((b) => {
    b.onclick = valideCaptcha;
  });
}

// window.onload = load();

function setBackgroundImage(id) {
  const url = `${captchaService}/images/${id}?token=${captchaToken}`;
  const elem = document.getElementById(id);
  elem.style.backgroundImage = `url(${url})`;
}

function initCaptcha() {
  if (!currentCaptcha) {
    currentCaptcha = true;
  }
  else {
    console.log('only one captcha available');
    return;
  }

  // init static interface
  const captcha = document.getElementById('captcha');
  captcha.replaceChildren();

  const title = document.createElement('h1');
  title.textContent = 'Résolvez ce puzzle';
  captcha.appendChild(title);

  const info = document.createElement('h4');
  info.textContent = 'Puis cliquez sur la bonne carte pour valider votre réponse';
  captcha.appendChild(info);

  const dragZone = document.createElement('div');
  dragZone.className = 'dragZone';

  {
    const p1 = document.createElement('div');
    p1.id = 'p1';
    p1.className = 'draggable';
    dragZone.appendChild(p1);
  }

  {
    const p2 = document.createElement('div');
    p2.id = 'p2';
    p2.className = 'draggable';
    // p2.style.backgroundImage = `url(${urlp2})`;
    dragZone.appendChild(p2);
  }

  {
    const p3 = document.createElement('div');
    p3.id = 'p3';
    p3.className = 'draggable';
    // p3.style.backgroundImage = `url(${urlp3})`;
    dragZone.appendChild(p3);
  }

  {
    const p4 = document.createElement('div');
    p4.id = 'p4';
    p4.className = 'draggable';
    // p4.style.backgroundImage = `url(${urlp4})`;
    dragZone.appendChild(p4);
  }

  const buttonZone = document.createElement('div');
  buttonZone.className = 'buttonZone';

  {
    const b1 = document.createElement('div');
    b1.id = 'b1';
    b1.className = 'mapButton';
    // b1.style.backgroundImage = `url(${urlb1})`;
    buttonZone.appendChild(b1);
  }

  {
    const b2 = document.createElement('div');
    b2.id = 'b2';
    b2.className = 'mapButton';
    // b2.style.backgroundImage = `url(${urlb2})`;
    buttonZone.appendChild(b2);
  }

  {
    const b3 = document.createElement('div');
    b3.id = 'b3';
    b3.className = 'mapButton';
    // b3.style.backgroundImage = `url(${urlb3})`;
    buttonZone.appendChild(b3);
  }

  const gameZone = document.createElement('div');
  gameZone.className = 'gameZone';
  gameZone.appendChild(dragZone);
  gameZone.appendChild(buttonZone);

  captcha.appendChild(gameZone);

  // init challenge & fetch images
  fetch(captchaService)
    .then((response) => response.json())
    .then((data) => {
      captchaToken = data.token;
      return true;
    })
    .then(() => {
      setBackgroundImage('p1');
      setBackgroundImage('p2');
      setBackgroundImage('p3');
      setBackgroundImage('p4');
      setBackgroundImage('b1');
      setBackgroundImage('b2');
      setBackgroundImage('b3');
    });

  loadEvents();
}
