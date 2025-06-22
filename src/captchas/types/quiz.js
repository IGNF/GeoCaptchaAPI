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

    let question = '';
    const response = Math.floor(Math.random() * 97) + 2;
    let order = _ORDERS[Math.floor(Math.random() * (_ORDERS.length - 1))];
    switch (order.order) {
      case 'BEFORE':
        question = order.question.replace('XX', response + 1);
        break;
      case 'BETWEEN':
        question = order.question.replace('XX', response - 1);
        question = question.replace('YY', response + 1);
        break;
      case 'AFTER':
        question = order.question.replace('XX', response - 1);
        break;
      default:
        onelogs.msg('error', { msg: `Quiz error, no order detected : ${order}` });
        return null;
    }

    const challenge = {
      question,
      response,
    };

    onelogs.msg('debug', challenge);
    return challenge;
  }

  testChallenge(challenge, infos) {
    onelogs.msg('info', { function: 'quiz / testChallenge' });
    onelogs.msg('debug', { msg: `response received = ${infos.response}` });
    onelogs.msg('debug', { msg: `response stored = ${challenge.response}` });

    if (
      'response' in challenge &&
      'response' in infos &&
      Number.isInteger(challenge.response) &&
      Number.isInteger(infos.response)
    ) {
      if (challenge.response === infos.response) {
        onelogs.msg('stat', {
          type: 'quiz',
          question: challenge.question,
          resultat: 'reussite',
          response: infos.response,
        });
        return true;
      }
    }
    onelogs.msg('stat', { type: 'quiz', question: challenge.question, resultat: 'echec', response: infos.response });
    return false;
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
    return 'text/json';
  }

  getRouter() {
    return null;
  }
  initGlobals() {
    oneglobals.setConfigGlobals('COLLECTION_QUIZ', 'quiz');
  }
}
