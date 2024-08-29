import onelogs from '../utils/onelogs.js';

// Constants
const LEN_STR = 20; // to adapt according to tests
const CHAR_LIST = 'abcdefghijklmnopqrstuvwxyz'.split('');

// Generate a random string
function generateRandomString(targetChars, length) {
    let result = '';
    for (let i = 0; i < length; i++) {
        result += targetChars[Math.floor(Math.random() * targetChars.length)];
    }
    return result;
}

async function mkChallenge() {
    onelogs.msg('verbose', 'counting / mkChallenge');

    const targetChars = [];
    
    // Create a list of unique numChars unique characters 
    const numChars = Math.floor(Math.random() * 3) + 3; // select 3 to 5 letters randomly
    while (targetChars.length < numChars) {
        const char = CHAR_LIST[Math.floor(Math.random() * CHAR_LIST.length)];
        if (!targetChars.includes(char)) {
            targetChars.push(char);
        }
    }

    // Generate a random string from targetChars and select a pivot char
    const targetStr = generateRandomString(targetChars, LEN_STR);
    const pivotChar = targetChars[Math.floor(Math.random() * targetChars.length)];
        
    const question = `Combien de fois apparait la lettre "${pivotChar}" dans la chaîne suivante: ${targetStr}`
    const response = targetStr.split(pivotChar).length - 1;

    const challenge = {
        question,
        response,
    }

    onelogs.msg('debug', challenge);
    return challenge;
}

function testChallenge(challenge, infos) {
  onelogs.msg('verbose', 'counting / testChallenge');
  onelogs.msg('debug', `response received = ${infos.response}`);
  onelogs.msg('debug', `response stored = ${challenge.response}`);

  if ('response' in challenge && 'response' in infos && Number.isInteger(challenge.response) && Number.isInteger(infos.response)) {
    if (challenge.response === infos.response) {
      return true;
    }
  }

  return false;
}

async function getResource(challenge) {
  onelogs.msg('verbose', 'counting / getResource');
  onelogs.msg('debug', `type: counting, question: ${challenge.question}`);

  if ('question' in challenge) {
    return { 'question': challenge.question };
  }

  return null;
}

export default { mkChallenge, testChallenge, getResource };
