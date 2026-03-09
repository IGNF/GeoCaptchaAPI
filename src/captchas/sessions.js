import util from 'util';

import onelogs from '../utils/onelogs.js';
import oneglobals from '../utils/oneglobals.js';
import mdb from '../backend/mdb-gw.js';

// create new session
// ip : origin
// type : type of captcha
// referer : referer of client application
// challenge : challenge linked to this session
async function create(type, ip, referer, challenge) {
  onelogs.msg('info', { function: 'Session / create' });
  onelogs.msg('debug', { msg: `session creation : ${type} from ${ip}` });

  if (challenge === null) {
    onelogs.msg('error', { msg: 'no challenge, returning null' });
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
    referer,
    visited: false,
    challengeId: '',
    response: null,
  };

  if (oneglobals.getFallbackMode()) {
    data.challengeId = 'fallback';
    data._id = oneglobals.getFallbackModeConfig().fallbackId;

    onelogs.msg('debug', { msg: `FALLBACK session  : ${util.inspect(data)}` });
    return data;
  }
  let doc = null;
  try {
    onelogs.msg('debug', { msg: `preparing new session : ${util.inspect(data)}` });
    doc = await mdb.createObject(oneglobals.get('COLLECTION_SESSIONS'), data);
    onelogs.msg('debug', { msg: `session created: ${util.inspect(doc)}` });
    if (doc === null) {
      return null;
    }
  }
  catch (err) {
    onelogs.msg('error', err);
    return null;
  }

  onelogs.msg('debug', { msg: `doc : ${util.inspect(doc)}` });
  return doc;
}

// true : honeypot field is not available or is available but not empty (anormal behavior)
// false : honeypot field is available and empty (normal behavior)
function honeypot_activated(infos) {
  onelogs.msg('info', { function: 'function sessions / honeypot_activated' });

  const field = oneglobals.get('HONEYPOT');
  if (field in infos && infos[field] === '') {
    return false;
  }
  else {
    onelogs.msg('error', { msg: `honeypot action: ${util.inspect(infos)}` });
    return true;
  }
}

async function add_challenge(sessionId, challengeId) {
  onelogs.msg('info', { function: 'session / add_challenge' });
  let result = null;

  let doc = null;
  try {
    doc = await mdb.getObject(oneglobals.get('COLLECTION_SESSIONS'), sessionId);
    if (doc === null) {
      onelogs.msg('error', { msg: `no session id ${sessionId} available` });
      return null;
    }
  }
  catch (err) {
    onelogs.msg('error', err);
    return null;
  }

  try {
    doc.challengeId = challengeId;
    result = await mdb.putObject(oneglobals.get('COLLECTION_SESSIONS'), doc);
  }
  catch (err) {
    onelogs.msg('error', err);
    return null;
  }

  onelogs.msg('debug', result);
  return result;
}

// update session with attempt
// id => challenge session id
// ip => origin ip
// referer => referer of client application
// infos => parameters of request
// available passe à false : une seule réponse est acceptée pour un challenge / session
// returns :
//   0 => attempt failure
//   1 => attempt success
//   N => number of attempts (N) > 1
//   null => error in attempt control
async function update(id, ip, referer, infos, isHuman) {
  onelogs.msg('info', { function: 'session / update' });

  let doc = null;
  try {
    doc = await mdb.getObject(oneglobals.get('COLLECTION_SESSIONS'), id);
    if (doc === null) {
      onelogs.msg('error', { msg: `no session id ${id} available` });
      return null;
    }
  }
  catch (err) {
    onelogs.msg('error', err);
    return null;
  }

  if (infos && infos != '') {
    doc.response = infos;
  }
  else {
    doc.response = {};
  }

  doc.attempts += 1;

  // first attempt ?
  if (doc.attempts > 1) {
    isHuman = doc.attempts;
    onelogs.msg('debug', { msg: 'too much attempts' });
  }
  else if (doc.attempts === 1) {
    doc.available = false;
    doc.ip = ip;
    doc.referer = referer;
    if (honeypot_activated(infos) === true) {
      isHuman = false;
    }

    if (isHuman == true) {
      isHuman = 1;
      doc.success = true;
      doc.end = Date.now();
    }
    else {
      isHuman = 0;
    }
  }

  try {
    onelogs.msg('debug', { function: 'Mise à jour de la session' });
    onelogs.msg('debug', { msg: `description du module :  ${util.inspect(doc)}` });
    await mdb.putObject(oneglobals.get('COLLECTION_SESSIONS'), doc);
  }
  catch (err) {
    onelogs.msg('error', err);
    return null;
  }

  onelogs.msg('debug', doc);
  return isHuman;
}

// return public fields to client
// marked as Visited !
async function read(id) {
  onelogs.msg('info', { function: 'session / read' });

  let doc = null;
  try {
    doc = await mdb.getObject(oneglobals.get('COLLECTION_SESSIONS'), id);
    if (doc === null) {
      onelogs.msg('error', { msg: `no session id ${id} available` });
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
    referer: doc.referer,
  };

  try {
    doc.visited = true;
    const result = await mdb.putObject(oneglobals.get('COLLECTION_SESSIONS'), doc);
    if (result === null) {
      onelogs.msg('error', { msg: `putObject on ${doc} error` });
      return null;
    }
  }
  catch (err) {
    onelogs.msg('error', err);
    return null;
  }

  onelogs.msg('debug', data);
  return data;
}

export default { create, update, read, add_challenge };
