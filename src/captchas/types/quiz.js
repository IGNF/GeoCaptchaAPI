import onelogs from '../../utils/onelogs.js';
import oneglobals from '../../utils/oneglobals.js';
import { Challenge } from '../Challenge.js';

const _ORDERS = [
  {
    order: 'BEFORE',
    question: 'Quel est le nombre juste avant XX ?',
  },
  {
    order: 'BETWEEN',
    question: 'Quel est le nombre entre XX et YY ?',
  },
  {
    order: 'AFTER',
    question: 'Quel est le nombre juste après XX ?',
  },
];

function newQuestion(response) {
  let order = _ORDERS[Math.floor(Math.random() * (_ORDERS.length - 1))];
  let question;
  switch (order.order) {
    case 'BEFORE':
      question = order.question.replace('XX', response * 1 + 1);
      break;
    case 'BETWEEN':
      question = order.question.replace('XX', response * 1 - 1);
      question = question.replace('YY', response * 1 + 1);
      break;
    case 'AFTER':
      question = order.question.replace('XX', response * 1 - 1);
      break;
    default:
      onelogs.msg('error', { msg: `Quiz error, no order detected : ${order}` });
      return null;
  }
  return question;
}

export class Quiz extends Challenge {
  getMongoModel() {
    return {
      name: { type: String, index: true, unique: true },
      question: String,
      response: String,
    };
  }

  getMongoOption() {
    return { typeKey: 'type', timestamps: true };
  }

  async makeChallenge() {
    onelogs.msg('info', { function: 'quiz / mkChallenge' });

    const challenge = {
      name: '',
      id: 0,
    };

    if (oneglobals.getFallbackMode()) {
      let captchas = Object.entries(oneglobals.getFallbackModeConfig().captchas).filter(
        // eslint-disable-next-line no-unused-vars
        ([_, obj]) => obj.type === 'quiz',
      );
      let [id, captcha] = captchas[Math.floor(Math.random() * captchas.length)];

      onelogs.msg('debug', { msg: `Captcha ${id} : ${captcha}` });
      challenge.id = id;
      challenge.name = 'quizFallback';
      //challenge.response = captcha.value;
      onelogs.msg('debug', {
        msg: `New quizFallback challenge created`,
      });
    }
    else {
      challenge.response = Math.floor(Math.random() * 97) + 2;
    }

    challenge.question = newQuestion(challenge.response);

    onelogs.msg('debug', challenge);
    return challenge;
  }

  testChallenge(challenge, infos) {
    onelogs.msg('info', { function: 'quiz / testChallenge' });
    onelogs.msg('debug', { msg: `response received = ${infos.response}` });
    onelogs.msg('debug', { msg: `response stored = ${challenge.response}` });
    onelogs.msg('debug', { msg: `response received type = ${typeof infos.response}` });
    onelogs.msg('debug', { msg: `response stored type = ${typeof challenge.response}` });

    if (
      challenge.response &&
      infos.response &&
      Number.isInteger(challenge.response) &&
      Number.isInteger(infos.response) &&
      challenge.response === infos.response
    ) {
      onelogs.msg('stat', {
        type: 'quiz',
        question: challenge.question,
        resultat: 'reussite',
        response: infos.response,
      });
      return true;
    }
    onelogs.msg('stat', { type: 'quiz', question: challenge.question, resultat: 'echec', response: infos.response });
    return false;
  }

  getFallbackChallenge(sessionId) {
    return {
      name: 'fallback',
      question: newQuestion(oneglobals.getFallbackModeConfig().captchas[sessionId].value),
      response: oneglobals.getFallbackModeConfig().captchas[sessionId].value * 1,
    };
  }

  async getRessource(challenge) {
    onelogs.msg('info', { function: 'quiz / getResource' });
    onelogs.msg('debug', { msg: `type: quiz, question: ${challenge.question}` });

    if ('question' in challenge) {
      return { question: challenge.question };
    }

    return null;
  }

  getChallengeType() {
    return 'quiz';
  }

  getRessourceType() {
    return 'application/json';
  }

  getRouter() {
    return null;
  }
  initGlobals() {
    oneglobals.setConfigGlobals('COLLECTION_QUIZ', 'quiz');
  }
}
