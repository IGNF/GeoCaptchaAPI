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

export class Quizz extends Challenge {
  getMongoModel() {
    return {
      name: String,
      question: String,
      response: String,
    };
  }

  getMongoOption() {
    return { timestamps: true };
  }

  async makeChallenge() {
    onelogs.msg('verbose', 'quiz / mkChallenge');

    let question = '';
    const response = Math.round(Math.random() * 100) + 1;
    let order = _ORDERS[Math.round(Math.random() * (_ORDERS.length - 1))];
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
        onelogs.msg('error', `Quiz error, no order detected : ${order}`);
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
    onelogs.msg('verbose', 'quiz / testChallenge');
    onelogs.msg('debug', `response received = ${infos.response}`);
    onelogs.msg('debug', `response stored = ${challenge.response}`);

    if (
      'response' in challenge &&
      'response' in infos &&
      Number.isInteger(challenge.response) &&
      Number.isInteger(infos.response)
    ) {
      if (challenge.response === infos.response) {
        onelogs.msg(
          'info',
          `stat: quiz,${challenge.question},reussite,${infos.response}`,
        );
        return true;
      }
    }
    onelogs.msg(
      'info',
      `stat: quiz,${challenge.question},echec,${infos.response}`,
    );
    return false;
  }

  async getRessource(challenge) {
    onelogs.msg('verbose', 'quiz / getResource');
    onelogs.msg('debug', `type: quiz, question: ${challenge.question}`);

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
