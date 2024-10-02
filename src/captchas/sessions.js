import util from 'util';

import onelogs from '../utils/onelogs.js';
import oneglobals from '../utils/oneglobals.js';
import mdb from '../backend/mdb-gw.js';
import quizCaptcha from './quiz.js';
import kingpinCaptcha from './kingpin.js';

// create new session
// ip : origin
// type : type of captcha
async function create(type, ip) {
  onelogs.msg('verbose', 'Session / create');
  onelogs.msg('debug', `session creation : ${type} from ${ip}`);

  let challenge = null;
  try {
    if (type === 'quiz') {
      challenge = await quizCaptcha.mkChallenge();
    }
    else if (type === 'kingpin') {
      challenge = await kingpinCaptcha.mkChallenge();
    }
    else {
      onelogs.msg('error', `captcha ${type} unknown`);
      return null;
    }
  }
  catch (err) {
    onelogs.msg('error', err);
    return null;
  }

  if (challenge === null) {
    onelogs.msg('error', 'mkChallenge error, returning null');
    return null;
  }

  // session fields
  const data = {
    // challenge of captcha type
    captcha: {
      type,
      challenge,
    },
    // source ip (socket or x-forward if behind a reverse proxy)
    ip,
    // client has send a good response on first attempt
    success: false,
    // number of attempts
    attempts: 0,
    // waiting for client response
    available: true,
    // creation date of the challenge
    begin: Date.now(),
    // end of the challenge (on success or failure)
    end: null,
  };

  let doc = null;
  try {
    doc = await mdb.createObject(oneglobals('COLLECTION_SESSIONS'), data);
    if (doc === null) {
      return null;
    }
  }
  catch (err) {
    onelogs.msg('error', err);
    return null;
  }

  onelogs.msg('debug', doc);
  return doc;
}

// true : honeypot field is not available or is available but not empty (anormal behavior)
// false : honeypot field is available and empty (normal behavior)
function honeypot_activated(infos) {
  onelogs.msg('verbose', 'function sessions / honeypot_activated');

  const field = oneglobals('HONEYPOT');
  if (field in infos && infos[field] === '') {
    return false;
  }
  else {
    onelogs.msg('error', `honeypot action: ${util.inspect(infos)}`);
    return true;
  }
}

// update session with attempt
// id => challenge session id
// ip => origin ip
// infos => parameters of request
// returns :
//   0 => attempt failure
//   1 => attempt success
//   N => number of attempts (N) > 1
//   null => error in attempt control
async function update(id, ip, infos) {
  onelogs.msg('verbose', 'session / update');
  let result = null;

  let doc = null;
  try {
    doc = await mdb.getObject(oneglobals('COLLECTION_SESSIONS'), id);
    if (doc === null) {
      onelogs.msg('error', `no session id ${id} available`);
      return null;
    }
  }
  catch (err) {
    onelogs.msg('error', err);
    return null;
  }

  doc.attempts += 1;

  // first attempt ?
  if (doc.attempts > 1) {
    result = doc.attempts;
    doc.available = false;
    onelogs.msg('debug', 'too much attempts');
  }
  else if (doc.attempts === 1) {
    doc.ip = ip;
    if (honeypot_activated(infos) === true) {
      result = false;
    }
    else if (doc.captcha.type === 'kingpin') {
      result = kingpinCaptcha.testChallenge(doc.captcha.challenge, infos);
    }
    else if (doc.captcha.type === 'quiz') {
      result = quizCaptcha.testChallenge(doc.captcha.challenge, infos);
    }
    else {
      onelogs.msg('error', `captcha ${doc.captcha.type} unknown`);
      return null;
    }

    if (result == true) {
      result = 1;
      doc.success = true;
      doc.end = Date.now();
    }
    else {
      result = 0;
    }
  }

  try {
    await mdb.putObject(oneglobals('COLLECTION_SESSIONS'), doc);
  }
  catch (err) {
    onelogs.msg('error', err);
    return null;
  }

  onelogs.msg('debug', doc);
  return result;
}

// return public fields to client
async function read(id) {
  onelogs.msg('verbose', 'session / read');

  let doc = null;
  try {
    doc = await mdb.getObject(oneglobals('COLLECTION_SESSIONS'), id);
    if (doc === null) {
      onelogs.msg('error', `no session id ${id} available`);
      return null;
    }
  }
  catch (err) {
    onelogs.msg('error', err);
    return null;
  }

  const data = {
    type: doc.captcha.type,
    ip: doc.ip,
    success: doc.success,
    attempts: doc.attempts,
    available: doc.available,
    begin: doc.begin,
    end: doc.end,
  };

  onelogs.msg('debug', data);
  return data;
}

async function getResource(session) {
  onelogs.msg('verbose', 'sessions / getResource');

  let doc = null;
  try {
    doc = await mdb.getObject(oneglobals('COLLECTION_SESSIONS'), session);
    if (doc === null) {
      onelogs.msg('error', `no session id ${session} available`);
      return null;
    }
  }
  catch (err) {
    onelogs.msg('error', err);
    return null;
  }

  try {
    if (doc.captcha.type === 'kingpin') {
      return await kingpinCaptcha.getResource(doc.captcha.challenge);
    }
    else if (doc.captcha.type === 'quiz') {
      return await quizCaptcha.getResource(doc.captcha.challenge);
    }
    else {
      onelogs.msg('error', `no captcha in ${util.inspect(doc)}`);
    }
  }
  catch (error) {
    onelogs.msg('error', error);
  }

  return null;
}

export default { create, update, read, getResource };
