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

/**
 * Generates a quiz question based on the expected response.
 *
 * Randomly selects a question type and replaces its placeHolders with values derived from the
 * expected response.
 *
 * @param {number|string} response - Expected numeric response used to generate the question.
 * @returns {string|null} Generated quiz question, or `null` if the question type is invalid.
 */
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
  /**
   * Returns the MongoDB schema definition for quiz challenges.
   *
   * @returns {object} Mongoose schema definition used to store quiz challenges.
   */
  getMongoModel() {
    return {
      name: { type: String, index: true, unique: true },
      question: String,
      response: String,
    };
  }

  /**
   * Returns the MongoDB configuration options for quiz challenges.
   *
   * @returns {{typeKey: string, timestamps: boolean}} MongoDB model options.
   */
  getMongoOption() {
    return { typeKey: 'type', timestamps: true };
  }

  /**
   * Creates a new quiz challenge.
   *
   * In fallback mode, selects a configures quiz fallback captcha. Otherwise, generates a random
   * numeric response and creates a corresponding question.
   *
   * @async
   * @returns {Promise<{name: string, id: number}>} The generated quiz challenge.
   */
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

  /**
   * Validates a user's response to a quiz challenge.
   *
   * The submitted response must be an integer and must exactly match the integer response stored
   * in the challenge.
   *
   * @param {object} challenge - Quiz challenge containing the expected response.
   * @param {object} infos - Submitted challenge information.
   * @returns {boolean} `true` when the submitted response matches the expected response, otherwise
   * `false`.
   */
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

  /**
   * Returns a quiz challenge from the fallback configuration.
   *
   * Uses tha fallback captcha associated with the given session identifier to generate the
   * question and expected numeric response.
   *
   * @param {string} sessionId - Identifier of the fallback captcha configuration.
   * @returns {object} The configured fallback quiz challenge.
   */
  getFallbackChallenge(sessionId) {
    return {
      name: 'fallback',
      question: newQuestion(oneglobals.getFallbackModeConfig().captchas[sessionId].value),
      response: oneglobals.getFallbackModeConfig().captchas[sessionId].value * 1,
    };
  }

  /**
   * Returns the question resource for a quiz challenge.
   *
   * The returned resource contains only the question intended to be presented to the client and
   * does not expose the expected response.
   *
   * @async
   * @param {object} challenge - Quiz challenges containing the question.
   * @returns {Promise<{question: string}|null>} An object containing the question, or `null` if no
   * question is available.
   */
  async getRessource(challenge) {
    onelogs.msg('info', { function: 'quiz / getResource' });
    onelogs.msg('debug', { msg: `type: quiz, question: ${challenge.question}` });

    if ('question' in challenge) {
      return { question: challenge.question };
    }

    return null;
  }

  /**
   * Returns the type identifier of this challenge implementation.
   *
   * @returns {string} challenge type, `quiz`.
   */
  getChallengeType() {
    return 'quiz';
  }

  /**
   * Returns the MME type of the quiz challenge resource.
   *
   * @returns {string} The resource MIME type, `text/json`.
   */
  getRessourceType() {
    return 'application/json';
  }

  /**
   * Returns the HTTP router for the quiz challenge.
   *
   * Quiz does not define any dedicated HTTP routes.
   *
   * @returns {null} No router is provided by this challenge implementation.
   */
  getRouter() {
    return null;
  }

  /**
   * Initialize global configuration required by the quiz challenge.
   *
   * Registers the MongoDB collection used to store quiz challenges.
   *
   * @returns {void}
   */
  initGlobals() {
    oneglobals.setConfigGlobals('COLLECTION_QUIZ', 'quiz');
  }
}
