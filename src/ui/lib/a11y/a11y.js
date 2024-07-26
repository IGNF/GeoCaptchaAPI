let a11y = {
  title: 'Répondez à la question',
  answer: null,
  input:null,
  create,
  createVerifyValue,
};

function create(question) {
  // add captcha
  let captcha = document.createElement('div');
  captcha.classList.add('captcha-a11y');

  // add container
  let container = document.createElement('div');
  container.classList.add('container');
  captcha.appendChild(container);

  // add question
  let questionLabel = document.createElement('label');
  //questionLabel.innerText = 'Quel nombre arrive après ' + Math.round(Math.random() * 98) + ' ?';
  questionLabel.innerText = question;
  questionLabel.htmlFor = 'question';
  container.appendChild(questionLabel);

  // add input
  a11y.input = document.createElement('input');
  a11y.input.id = 'question';
  a11y.input.type = 'text';
  a11y.input.setAttribute('inputmode', 'numeric');
  //input.setAttribute('placeholder', '42');
  container.appendChild(a11y.input);

  return {
    captcha,
    onAppend() {
      // set focus on input
      a11y.input.focus();
    },
  };
}

function createVerifyValue() {
  a11y.answer = a11y.input.value*1;
  return btoa(
    JSON.stringify({response: a11y.answer })
  );
}

export { a11y };
