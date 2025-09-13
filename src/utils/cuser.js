import validator from 'validator';
import mdb from '../backend/mdb-gw.js';
import onelogs from './onelogs.js';
import oneglobals from './oneglobals.js';
import cleanReferer from './cleanreferer.js';

async function createUser(info, hashedKey) {
  onelogs.msg('info', { function: 'cuser / createUser' });
  onelogs.msg('debug', info);

  if (info.appId === undefined) {
    onelogs.msg('error', { msg: 'no appId avalaible' });
    return false;
  }

  if (!validator.isLength(info.appId, { min: 5 })) {
    onelogs.msg('error', { msg: 'appId length too short, minimum is 5' });
    return false;
  }

  if (info.email === undefined || !validator.isEmail(info.email)) {
    onelogs.msg('error', { msg: 'no email available' });
    return false;
  }

  if (info.referer === undefined || !Array.isArray(info.referer)) {
    onelogs.msg('error', { msg: 'referer not an array', referer: info.referer });
    return false;
  }
  else {
    for (const currentReferer of info.referer) {
      if (!validator.isURL(currentReferer)) {
        onelogs.msg('error', { msg: 'referer not an URL', referer: info.referer });
        return false;
      }
    }
    info.referer = info.referer.map((referer) => cleanReferer(referer));
  }

  if (
    info.role === undefined ||
    !validator.isIn(info.role, [oneglobals.get('PRIVATE_ROLE'), oneglobals.get('ADMIN_ROLE')])
  ) {
    onelogs.msg('error', { msg: 'no role available' });
    return false;
  }

  try {
    let user = await mdb.findUser(info.appId);
    if (user === null) {
      user = { ...info, apiKey: hashedKey };
    }
    else {
      onelogs.msg('error', { msg: 'User already exists' });
      return false;
    }
    return await mdb.putObject(oneglobals.get('COLLECTION_CUSERS'), user);
  }
  catch (err) {
    onelogs.msg('error', err);
    return null;
  }
}

async function updateUser(info) {
  onelogs.msg('info', { function: 'cuser / updateUser' });
  onelogs.msg('debug', info);

  //probablement pas nécéssaire en réalité, car utilisation de l'ID mongo !
  if (info.appId === undefined) {
    onelogs.msg('error', { function: ' appId is mandatory to update User' });
    return false;
  }

  if (!validator.isEmail(info.email)) {
    onelogs.msg('error', { msg: 'email inconsistant' });
    return false;
  }

  if (info.referer === undefined || !validator.isArray(info.referer)) {
    onelogs.msg('error', { msg: 'referer not an array', referer: info.referer });
    return false;
  }
  else {
    for (const currentReferer of info.referer) {
      if (!validator.isURL(currentReferer)) {
        onelogs.msg('error', { msg: 'referer not an URL', referer: info.referer });
        return false;
      }
    }
  }

  if (!validator.isIn(info.role, [oneglobals.get('PRIVATE_ROLE'), oneglobals.get('ADMIN_ROLE')])) {
    onelogs.msg('error', { msg: 'role inconsistant' });
    return false;
  }

  try {
    let user = await mdb.findUser(info.appId);
    if (user === null) {
      onelogs.msg('error', { msg: 'non existent User' });
      return false;
    }
    else {
      //TODO : vérifier qu'on ne peux pas mettre à jour l'API_KEY
      for (const key in info) {
        user[key] = info[key];
      }
    }
    return await mdb.putObject(oneglobals.get('COLLECTION_CUSERS'), user);
  }
  catch (err) {
    onelogs.msg('error', err);
    return null;
  }
}

async function renewApiKey(info, apiKey) {
  onelogs.msg('info', { function: 'cuser / renewApiKey' });
  onelogs.msg('debug', info);

  try {
    let user = await mdb.findUser(info.appId);
    if (user === null) {
      onelogs.msg('error', { msg: 'User do not exist' });
      return false;
    }
    else {
      user['apiKey'] = apiKey;
      return await mdb.putObject(oneglobals.get('COLLECTION_CUSERS'), user);
    }
  }
  catch (err) {
    onelogs.msg('error', err);
    return null;
  }
}

export default { createUser, updateUser, renewApiKey };
