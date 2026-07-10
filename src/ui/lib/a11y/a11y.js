let a11y = {
  title: 'Répondez à la question',
  answer: null,
  input: null,
  create,
  createVerifyValue,
};

function create(response) {
  // add captcha
  let captcha = document.createElement('div');
  captcha.classList.add('captcha-a11y');

  // add container
  let container = document.createElement('div');
  container.classList.add('container', 'fr-input-group');
  captcha.appendChild(container);

  // add question
  let questionLabel = document.createElement('label');
  questionLabel.classList.add('fr-label');
  questionLabel.innerText = response.question;
  questionLabel.htmlFor = 'question';
  container.appendChild(questionLabel);

  // add input
  a11y.input = document.createElement('input');
  a11y.input.classList.add('fr-input');
  a11y.input.id = 'question';
  a11y.input.type = 'text';
  a11y.input.setAttribute('required', true);
  a11y.input.setAttribute('pattern', '[0-9]+');
  a11y.input.setAttribute('inputmode', 'numeric');
  a11y.input.setAttribute('autocomplete', 'off');
  container.appendChild(a11y.input);

  return {
    captcha,
    focusableElement: a11y.input,
  };
}

function createVerifyValue() {
  a11y.answer = a11y.input.value * 1;
  return btoa(JSON.stringify({ response: a11y.answer }));
}

export { a11y };
