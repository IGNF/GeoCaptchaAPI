import onelogs from '../utils/onelogs.js';
import mdb from '../backend/mdb-gw.js';

async function mkChallenge() {
  onelogs.msg('verbose', 'quiz / mkChallenge');
  let challenge = null;

  try {
    const objs = await mdb.getRandomObjects('quiz', 1);
    if (!Array.isArray(objs) || objs.length !== 1) {
      onelogs.msg('error', 'No quiz available');
      return null;
    }

    // choix de l'image
    const { name } = objs[0].name;

    challenge = {
      name,
    };
  }
  catch (err) {
    onelogs.msg('error', err);
    return null;
  }

  onelogs.msg('debug', challenge);
  return challenge;
}

function testChallenge(challenge, infos) {
  onelogs.msg('verbose', 'quiz / testChallenge');  
  onelogs.msg('debug', `response = ${infos.response}`);

  if (response in challenge && reponse in infos) {
    if (challenge.response === infos.challenge ) {
      return true;
    } 
  }

  return false;
}

async function getResource(challenge) {
  onelogs.msg('verbose', 'quiz / getResource');

  const { question } = challenge;
  onelogs.msg('debug', `type: quiz, question: ${question}`);

  if (question in challenge && challenge.question.length > 1) {
    return { question };
  }  
  return null;
}

export default { mkChallenge, testChallenge, getResource };
