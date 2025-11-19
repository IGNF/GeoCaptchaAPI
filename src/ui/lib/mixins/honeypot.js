// honeypot
let hInput = null;

function create(captchaBox) {
  let h = document.createElement('div');
  h.classList.add('visually-hidden');

  // add label
  let hLabel = document.createElement('label');
  hLabel.innerText = 'Votre email';
  hLabel.htmlFor = 'email';
  h.appendChild(hLabel);

  // add input
  hInput = document.createElement('input');
  hInput.id = 'email';
  hInput.type = 'email';
  hInput.name = 'email';
  hInput.autocomplete = 'off';
  hInput.setAttribute('tabindex', -1);
  h.appendChild(hInput);

  captchaBox.appendChild(h);
}

function createVerifyValue(verifyValue) {
  // decode str
  let json = JSON.parse(atob(verifyValue));
  // add honeypot
  json.h = hInput.value;
  // encode again
  return btoa(JSON.stringify(json));
}

export default { create, createVerifyValue };
