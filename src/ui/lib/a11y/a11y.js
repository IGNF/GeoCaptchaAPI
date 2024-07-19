let a11y = {
  title: 'Répondez à la question',
  answer: null,
  create,
  createVerifyValue,
};

function create() {
  // add captcha
  let captcha = document.createElement('div');
  captcha.classList.add('captcha-a11y');

  // add container
  let container = document.createElement('div');
  container.classList.add('container');
  captcha.appendChild(container);

  // add question
  let questionLabel = document.createElement('label');
  questionLabel.innerText = 'Quel nombre arrive après ' + Math.round(Math.random() * 98) + ' ?';
  questionLabel.htmlFor = 'question';
  container.appendChild(questionLabel);

  // add input
  let input = document.createElement('input');
  input.id = 'question';
  input.type = 'text';
  input.setAttribute('inputmode', 'numeric');
  //input.setAttribute('placeholder', '42');
  container.appendChild(input);

  return {
    captcha,
    onAppend() {
      // set focus on input
      input.focus();
    },
  };
}

function createVerifyValue(anwser) {
  return btoa(
    JSON.stringify({
      anwser,
    }),
  );
}

export { a11y };
