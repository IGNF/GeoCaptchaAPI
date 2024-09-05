import onelogs from '../utils/onelogs.js';
import mdb from '../backend/mdb-gw.js';

const _ORDERS = [
  {
    order: 'BEFORE',
    question: 'quel nombre est avant XX ?',
  },
  {
    order: 'BETWEEN',
    question: 'quel nombre est entre XX et YY ?'
  },
  {
    order: 'AFTER',
    question: 'quel nombre est après XX ?',
  },
];

async function mkChallenge() {
  onelogs.msg('verbose', 'quiz / mkChallenge');

  let question = '';
  const response = Math.round(Math.random() * 100) + 1;

  //select a random order from BEFORE, BETWEEN and AFTER
  let order = _ORDERS[Math.round(Math.random() * (_ORDERS.length - 1))];
  
  switch (order.order) {
    case 'BEFORE':
      question = order.question.replace('XX', response+1);
      break;
    case 'BETWEEN':
      question = order.question.replace('XX', response-1);
      question = question.replace('YY', response+1);
      break;
    case 'AFTER':
      question = order.question.replace('XX', response-1);
      break;
    default:
      onelogs.msg('error', `Quiz error, no order detected : ${order}`);
      return null;
  }

  const challenge = {
    question,
    response,
  }

  onelogs.msg('debug', challenge);
  return challenge;
}

function testChallenge(challenge, infos) {
  onelogs.msg('verbose', 'quiz / testChallenge');
  onelogs.msg('debug', `response received = ${infos.response}`);  
  onelogs.msg('debug', `response stored = ${challenge.response}`);

  if ('response' in challenge && 'response' in infos && Number.isInteger(challenge.response) && Number.isInteger(infos.response)) {
    if (challenge.response === infos.response ) {
      return true;
    } 
  }

  return false;
}

async function getResource(challenge) {
  onelogs.msg('verbose', 'quiz / getResource');
  onelogs.msg('debug', `type: quiz, question: ${challenge.question}`);

  if ('question' in challenge) {
    return { 'question': challenge.question };
  }

  return null;
}

export default { mkChallenge, testChallenge, getResource };
