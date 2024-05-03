import util from 'util';

import onelogs from '../utils/onelogs.js';
import mdb from '../backend/mdb-gw.js';
import puzzleCaptcha from './puzzle.js';
import kingpinCaptcha from './kingpin.js';

async function create(type, ip) {
  onelogs.msg('verbose', 'create Session');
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

  onelogs.msg('debug', data);
  return doc;
}

async function update(id, ip, infos) {
  onelogs.msg('verbose', 'update session');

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
    if (doc.payload.captcha === 'kingpin') {
      doc.success = kingpinCaptcha.testChallenge(doc.payload.challenge, infos);
    }
    else if (doc.payload.captcha === 'puzzle') {
      doc.success = puzzleCaptcha.testChallenge(doc.payload.challenge, infos);
    }
    else {
      onelogs.msg('error', `captcha ${doc.payload.captcha} unknown`);
      return false;
    }
    if (doc.success === true) {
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
  return true;
}

async function read(id) {
  onelogs.msg('verbose', 'read session');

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
    if (payload.captcha in ['kingpin', 'puzzle']) {
      return await puzzleCaptcha.getResource(payload, id);
    }
    else if (payload.captcha === 'kingpin') {
      return await kingpinCaptcha.getResource(payload, id);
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
