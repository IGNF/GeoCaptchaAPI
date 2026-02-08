import util from 'util';
import validator from 'validator';
import mdb from './mdb-gw.js';
import onelogs from '../utils/onelogs.js';
import oneglobals from '../utils/oneglobals.js';
import token from '../utils/tokens.js';

async function create(infos, hashedKey) {
  onelogs.msg('info', { function: 'cusers / create' });
  onelogs.msg('debug', infos);

  if (infos.appId === undefined) {
    onelogs.msg('error', { msg: 'no appId avalaible' });
    throw new Error('cusers / create /  no appId avalaible');
  }

  if (!validator.isLength(infos.appId, { min: 5 })) {
    onelogs.msg('error', { msg: 'appId length too short, minimum is 5' });
    throw new Error('cusers / create / appId length too short, minimum is 5');
  }

  if (infos.email === undefined || !validator.isEmail(infos.email)) {
    onelogs.msg('error', { msg: 'no email available' });
    throw new Error('cusers / create / no email available');
  }

  if (infos.referer === undefined || !Array.isArray(infos.referer)) {
    onelogs.msg('error', { msg: 'referer not an array', referer: infos.referer });
    throw new Error('cusers / create / referer not an array');
  }
  else {
    for (const currentReferer of infos.referer) {
      if (!validator.isURL(currentReferer)) {
        onelogs.msg('error', { msg: 'referer not URL compliant', referer: infos.referer });
        throw new Error('cusers / create / referer not URL compliant');
      }
      const CleanedReferer = cleanReferer(currentReferer);
      if (CleanedReferer === '') {
        onelogs.msg('error', { msg: 'referer error', referer: infos.referer });
        throw new Error('cusers / create / referer error');
      }
    }
    infos.referer = infos.referer.map((referer) => cleanReferer(referer));
  }

  if (
    infos.role === undefined ||
    !validator.isIn(infos.role, [oneglobals.get('PRIVATE_ROLE'), oneglobals.get('ADMIN_ROLE')])
  ) {
    onelogs.msg('error', { msg: 'no role available' });
    throw new Error('cusers / create / no role available');
  }

  const Model = await mdb.getModel(oneglobals.get('COLLECTION_CUSERS'));
  if (Model === null) {
    throw new Error('cusers / create / no cusers model available');
  }

  let newUser = null;
  try {
    let currentUser = await find(infos.appId);
    if (currentUser === null) {
      onelogs.msg('debug', { msg: 'creating new object' });
      currentUser = { ...infos, apiKey: hashedKey };
      const newUserModel = new Model(infos);
      newUser = await newUserModel.save();
    }
    else {
      onelogs.msg('error', { msg: 'User already exists' });
      return false;
    }
    return newUser;
  }
  catch (e) {
    onelogs.msg('error', e);
    return null;
  }
}

async function update(infos) {
  onelogs.msg('info', { function: 'cusers / update' });
  onelogs.msg('debug', infos);

  if (infos.appId === undefined) {
    onelogs.msg('error', { msg: 'no appId avalaible' });
    throw new Error('cusers / update /  no appId avalaible');
  }

  if (infos.email === undefined || !validator.isEmail(infos.email)) {
    onelogs.msg('error', { msg: 'no email available' });
    throw new Error('cusers / update / no email available');
  }

  if (infos.referer === undefined || !Array.isArray(infos.referer)) {
    onelogs.msg('error', { msg: 'referer not an array', referer: infos.referer });
    throw new Error('cusers / update / referer not an array');
  }
  else {
    for (const currentReferer of infos.referer) {
      if (!validator.isURL(currentReferer)) {
        onelogs.msg('error', { msg: 'referer not URL compliant', referer: infos.referer });
        throw new Error('cusers / update / referer not URL compliant');
      }
      const CleanedReferer = cleanReferer(currentReferer);
      if (CleanedReferer === '') {
        onelogs.msg('error', { msg: 'referer error', referer: infos.referer });
        throw new Error('cusers / update / referer error');
      }
    }
    infos.referer = infos.referer.map((referer) => cleanReferer(referer));
  }

  if (
    infos.role === undefined ||
    !validator.isIn(infos.role, [oneglobals.get('PRIVATE_ROLE'), oneglobals.get('ADMIN_ROLE')])
  ) {
    onelogs.msg('error', { msg: 'no role available' });
    throw new Error('cusers / update / no role available');
  }

  let newUser = null;
  try {
    const currentUser = await find(infos.appId);
    if (currentUser != null) {
      onelogs.msg('debug', { msg: 'updating object' });
      for (const [key, value] of Object.entries(infos)) {
        currentUser[key] = value;
      }
      newUser = await currentUser.save();
    }
    return newUser;
  }
  catch (e) {
    onelogs.msg('error', e);
    return null;
  }
}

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

async function findPage(cursor, order, fields, nbObjects) {
  onelogs.msg('info', { function: 'cusers / findPage' });
  let objs = [];

  try {
    if (!Array.isArray(fields)) {
      fields = ['appId', 'role', 'referer', 'email', 'createdAt', 'updatedAt'];
    }
    if ('apiKey' in fields) {
      delete fields.apiKey;
    }
    return await mdb.findPage(oneglobals.get('COLLECTION_CUSERS'), cursor, order, fields, nbObjects);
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
  create,
  update,
  renewApiKey,
  validateCredentials,
  find,
  findAll,
  findPage,
  remove,
  cleanReferer,
};
