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

  const data = {
    captcha: {
      type,
      challenge,
    },
    ip,
    success: false,
    attempts: 0,
    available: true,
    begin: Date.now(),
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
      return false;
    }
  }
  catch (err) {
    onelogs.msg('error', err);
    return false;
  }

  doc.attempts += 1;

  // first attempt ?
  if (doc.attempts === 1) {
    doc.ip = ip;
    if (doc.captcha.type === 'kingpin') {
      result = kingpinCaptcha.testChallenge(doc.captcha.challenge, infos);
    }
    else if (doc.captcha.type === 'puzzle') {
      result = puzzleCaptcha.testChallenge(doc.captcha.challenge, infos);
    }
    else {
      onelogs.msg('error', `captcha ${doc.captcha.type} unknown`);
      return false;
    }

    if (result) {
      doc.success === true;
      doc.end = Date.now();
    }
  }
  else {
    doc.available = false;
  }

  try {
    await doc.save();
  }
  catch (err) {
    onelogs.msg('error', err);
    return false;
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

async function getResource(payload, id) {
  onelogs.msg('verbose', 'sessions / getResource');

  try {
    if (payload.captcha.type === 'kingpin') {
      return await kingpinCaptcha.getResource(payload.captcha.challenge, id);
    }
    else if (payload.captcha.type === 'puzzle') {
      return await puzzleCaptcha.getResource(payload.captcha.challenge, id);
    }
    else {
      onelogs.msg('error', `no captcha in ${util.inspect(payload)}`);
    }
  }
  catch (error) {
    onelogs.msg('error', error);
  }

  return null;
}

export default { create, update, read, getResource };
