import validator from 'validator';
import mdb from '../backend/mdb-gw.js';
import onelogs from './onelogs.js';
import oneglobals from './oneglobals.js';

async function createUser(info, hashedKey) {
  onelogs.msg('verbose', 'cuser / createUser');
  onelogs.msg('debug', info);

  if (info.appId === undefined || !validator.isLength(info.appId, { min: 5 })) {
    onelogs.msg('error', 'no appId avalaible');
    return false;
  }

  if (info.email === undefined || !validator.isEmail(info.email)) {
    onelogs.msg('error', 'no email available');
    return false;
  }

  if (info.referer === undefined || !validator.isURL(info.referer)) {
    onelogs.msg('error', 'no referer available');
    return false;
  }

  if (
    info.role === undefined ||
    !validator.isIn(info.role, [
      oneglobals.get('PRIVATE_ROLE'),
      oneglobals.get('ADMIN_ROLE'),
    ])
  ) {
    onelogs.msg('error', 'no role available');
    return false;
  }

  try {
    let user = await mdb.findUser(info.appId);
    if (user === null) {
      user = { ...info, apiKey: hashedKey };
    }
    else {
      onelogs.msg('error', 'User already exists');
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
  onelogs.msg('verbose', 'cuser / updateUser');
  onelogs.msg('debug', info);

  //probablement pas nécéssaire en réalité, car utilisation de l'ID mongo !
  if (info.appId === undefined) {
    onelogs.msg('error', ' appId is mandatory to update User');
    return false;
  }

  if (!validator.isEmail(info.email)) {
    onelogs.msg('error', 'email inconsistant');
    return false;
  }

  if (!validator.isURL(info.referer)) {
    onelogs.msg('error', 'referer inconsistant');
    return false;
  }

  if (
    !validator.isIn(info.role, [
      oneglobals.get('PRIVATE_ROLE'),
      oneglobals.get('ADMIN_ROLE'),
    ])
  ) {
    onelogs.msg('error', 'role inconsistant');
    return false;
  }

  try {
    let user = await mdb.findUser(info.appId);
    if (user === null) {
      onelogs.msg('error', 'non existent User');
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
  onelogs.msg('verbose', 'cuser / renewApiKey');
  onelogs.msg('debug', info);

  try {
    let user = await mdb.findUser(info.appId);
    if (user === null) {
      onelogs.msg('error', 'User do not exist');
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
