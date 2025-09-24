import util from 'util';
import validator from 'validator';
import mdb from './mdb-gw.js';
import onelogs from '../utils/onelogs.js';
import oneglobals from '../utils/oneglobals.js';
import token from '../utils/tokens.js';

async function renewApiKey(appId, apiKey) {
  onelogs.msg('info', { function: 'cusers / renewApiKey' });
  onelogs.msg('debug', appId, apiKey);

  const Model = await mdb.getModel(oneglobals.get('COLLECTION_CUSERS'));
  if (Model === null) {
    return null;
  }
  try {
    let user = await find(appId);
    if (user === null) {
      onelogs.msg('error', { msg: 'User do not exist' });
      return false;
    }
    else {
      user['apiKey'] = apiKey;
      await user.save();
    }
  }
  catch (err) {
    onelogs.msg('error', err);
    return null;
  }
}

async function createOrUpdate(infos) {
  onelogs.msg('info', { function: 'cusers / createOrUpdate' });
  let result = null;

  if (infos.appId === undefined) {
    onelogs.msg('error', { msg: 'no appId avalaible' });
    throw new Error('cusers / createOrUpdate / no appId avalaible');
  }

  if (!validator.isLength(infos.appId, { min: 5 })) {
    onelogs.msg('error', { msg: 'appId length too short, minimum is 5' });
    throw new Error('cusers / createOrUpdate / appId length too short, minimum is 5');
  }

  if (infos.email === undefined || !validator.isEmail(infos.email)) {
    onelogs.msg('error', { msg: 'no email available' });
    throw new Error('cusers / createOrUpdate / no email available');
  }

  if (infos.referer === undefined || !Array.isArray(infos.referer)) {
    onelogs.msg('error', { msg: 'referer not an array', referer: infos.referer });
    throw new Error('cusers / createOrUpdate / referer not an array');
  }
  else {
    for (const currentReferer of infos.referer) {
      if (!validator.isURL(currentReferer)) {
        onelogs.msg('error', { msg: 'referer not URL compliant', referer: infos.referer });
        throw new Error('cusers / createOrUpdate / referer not URL compliant');
      }
      const cur = cleanReferer(currentReferer);
      if (cur === '') {
        onelogs.msg('error', { msg: 'referer error', referer: infos.referer });
        throw new Error('cusers / createOrUpdate / referer error');
      }
    }

    infos.referer = infos.referer.map((referer) => cleanReferer(referer));
  }

  if (
    infos.role === undefined ||
    !validator.isIn(infos.role, [oneglobals.get('PRIVATE_ROLE'), oneglobals.get('ADMIN_ROLE')])
  ) {
    onelogs.msg('error', { msg: 'no role available' });
    throw new Error('cusers / createOrUpdate / no role available');
  }

  const Model = await mdb.getModel(oneglobals.get('COLLECTION_CUSERS'));
  if (Model === null) {
    return null;
  }

  let obj = null;

  try {
    const currentObj = await find(infos.appId);
    if (currentObj === null) {
      onelogs.msg('debug', { msg: 'creating new object' });
      const newobj = new Model(infos);
      obj = await newobj.save();
    }
    else {
      onelogs.msg('debug', { msg: 'updating object' });
      for (const [key, value] of Object.entries(infos)) {
        currentObj[key] = value;
      }
      obj = await currentObj.save();
    }
    result = obj;
  }
  catch (e) {
    onelogs.msg('error', e);
    result = null;
  }

  onelogs.msg('debug', { ...obj });
  return result;
}

async function validateCredentials(appId, apiKey) {
  onelogs.msg('info', { function: 'cusers / findUserCredentials' });
  let obj = null;

  const model = await mdb.getModel(oneglobals.get('COLLECTION_CUSERS'));
  if (model === null) {
    return null;
  }
  let validation = false;
  try {
    obj = await model.findOne({ appId });
    onelogs.msg('debug', { msg: `findOne valid user : ${util.inspect(obj)}` });
    validation = await token.verifyKey(apiKey, obj.apiKey);
  }
  catch (e) {
    onelogs.msg('debug', e);
    obj = null;
  }
  if (validation) {
    onelogs.msg('debug', { msg: `findUserCredentials: ${util.inspect(obj)}` });
    return obj.role;
  }
  else {
    return null;
  }
}

async function find(appId) {
  onelogs.msg('info', { function: 'cusers / findUser' });
  let obj = null;

  const model = await mdb.getModel(oneglobals.get('COLLECTION_CUSERS'));
  if (model === null) {
    return null;
  }

  try {
    obj = await model.findOne({ appId });
    onelogs.msg('debug', { msg: `findOne result: ${util.inspect(obj)}` });
  }
  catch (e) {
    onelogs.msg('debug', e);
    obj = null;
  }

  onelogs.msg('debug', { msg: `findUser: ${util.inspect(obj)}` });
  if (!obj) {
    return null;
  }
  return obj;
}

async function remove(appId) {
  onelogs.msg('info', { function: 'cusers / deleteUser' });
  let result = false;

  const Model = await mdb.getModel(oneglobals.get('COLLECTION_CUSERS'));
  if (Model === null) {
    return null;
  }

  try {
    const elem = await Model.findOneAndDelete({ appId });

    if (elem !== undefined && elem !== null) {
      onelogs.msg('debug', { msg: `delete cuser ${appId}` });
      result = true;
    }
    else {
      onelogs.msg('debug', { msg: `no cuser ${appId}` });
      result = false;
    }
  }
  catch (e) {
    onelogs.msg('error', e);
    result = false;
  }

  return result;
}

// List first objects
async function findAll(firstObject, nbObjects) {
  onelogs.msg('info', { function: 'cusers / findAll' });
  let objs = [];

  try {
    objs = await mdb.findAll(oneglobals.get('COLLECTION_CUSERS'), firstObject, nbObjects);
    objs.map((user) => {
      const plainUser = { ...user }['_doc']; // Pour pouvoir retirer un attribut mongoose
      //remove apiKey from results
      delete plainUser.apiKey;
      // breaking change : referer passe de string à array
      if (!Array.isArray(plainUser.referer)) {
        plainUser.referer = [plainUser.referer];
      }
      return plainUser;
    });
  }
  catch (e) {
    onelogs.msg('error', e);
  }

  return objs;
}

function cleanReferer(referer) {
  onelogs.msg('info', { function: 'referer / cleanReferer' });

  onelogs.msg('debug', { msg: `type of referer : ${typeof referer}, value : ${referer}` });
  // Si l'URL ne commence pas par "http://" ou "https://", on y ajoute "http://"
  if (referer) {
    if (!/^https?:\/\//i.test(referer)) {
      referer = 'http://' + referer;
    }
  }
  else {
    return '';
  }

  // Expression régulière pour extraire le FQDN et le port (si présent)
  const regex = /^(?:https?:\/\/)+(?:[^@]+@)?([a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*)(?::(\d+))?(?:[/%#?]+[^ ]*)?$/i;

  const match = referer.match(regex);

  onelogs.msg('debug', { msg: `${match}` });

  if (match) {
    const fqdn = match[1]; // Le FQDN
    const port = match[2]; // Le port (si présent)

    onelogs.msg('debug', { msg: `referer return : ${fqdn} : ${port}` });

    return fqdn + '' + (port ? ':' + port : '');
  }
  else {
    return '';
  }
}

export default {
  renewApiKey,
  createOrUpdate,
  validateCredentials,
  find,
  findAll,
  remove,
  cleanReferer,
};
