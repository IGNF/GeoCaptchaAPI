import util from 'util';

import onelogs from '../utils/onelogs.js';
import mdb from '../backend/mdb-gw.js';
import puzzleCaptcha from './puzzle.js';
import kingpinCaptcha from './kingpin.js';

async function create(type, ip) {
  onelogs.msg('verbose', 'Session / create');
  onelogs.msg('debug', `session creation : ${type} from ${ip}`);

  let challenge = null;
  try {
    if (type === 'puzzle') {
      challenge = await puzzleCaptcha.mkChallenge();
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
    doc = await mdb.createObject('sessions', data);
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

async function update(id, ip, infos) {
  onelogs.msg('verbose', 'session / update');
  let result = false;

  let doc = null;
  try {
    doc = await mdb.getObject('sessions', id);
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
  if (doc.attempts === 1) {
    doc.ip = ip;
    if (doc.captcha.type === 'kingpin') {
      result = kingpinCaptcha.testChallenge(doc.captcha.challenge, infos);
    }
    else if (doc.captcha.type === 'puzzle') {
      //result = puzzleCaptcha.testChallenge(doc.captcha.challenge, infos);
      result = null;
    }
    else {
      onelogs.msg('error', `captcha ${doc.captcha.type} unknown`);
      return null;
    }

    if (result) {
      doc.success = true;
      doc.end = Date.now();
    }
  }
  else {
    doc.available = false;
    onelogs.msg('too much attempts');
    result = null;
  }

  try {
    await doc.save();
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
    doc = await mdb.getObject('sessions', id);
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
    doc = await mdb.getObject('sessions', session);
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
    else if (doc.captcha.type === 'puzzle') {
      return await puzzleCaptcha.getResource(doc.captcha.challenge);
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
