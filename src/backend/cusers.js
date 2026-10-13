import util from 'util';
import validator from 'validator';
import mdb from './mdb-gw.js';
import onelogs from '../utils/onelogs.js';
import oneglobals from '../utils/oneglobals.js';
import token from '../utils/tokens.js';

/**
 * Validates and creates a new user in the Cusers collection.
 *
 * Validates the user's application ID, email address, referer URLs, and role before creating the
 * user. Referer URLs are normalized using `cleanReferer()`.
 *
 * A user with the same `appId` cannot be created twice.
 *
 * @async
 * @param {object} infos - User information used to create the document.
 * @param {string} infos.appId - Unique application identifier, with a minimum length of 5
 * characters.
 * @param {string} infos.email - User email address.
 * @param {string[]} infos.referer - List of allowed referer URLs.
 * @param {string} infos.role - User role, which must be a configured private or admin role.
 * @param {string} hashedKey - Hashed API key associated with the user.
 * @returns {Promise<object|boolean|null>} The newly created user, `false` if the user already
 * exists, or `null` if the creation fails.
 * @throws {Error} When required user information is missing or invalid, or when the Cuser model is
 * unavailable.
 */
async function create(infos, hashedKey) {
  onelogs.msg('info', { function: 'cusers / create' });
  onelogs.msg('debug', infos);

  if (infos.appId === undefined) {
    onelogs.msg('error', { msg: 'no appId available' });
    throw new Error('cusers / create /  no appId available');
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
      if (!validateReferer(currentReferer)) {
        onelogs.msg('error', { msg: 'referer not URL compliant', referer: currentReferer });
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

/**
 * Validates and updates an existing user in the Cusers collection.
 *
 * Validates the user's application ID, email address, referer URLs, and role
 * before updating the user. Referer URLs are normalized using `cleanReferer()`.
 *
 * @async
 * @param {object} infos - User information used to update the document.
 * @param {string} infos.appId - Application identifier of the user to update.
 * @param {string} infos.email - User email address.
 * @param {string[]} infos.referer - List of allowed referer URLs.
 * @param {string} infos.role - User role, which must be  a configured private or admin role.
 * @returns {Promise<object|null>} The updated user, or `null` when the user does not exist or the
 * update fails.
 */
async function update(infos) {
  onelogs.msg('info', { function: 'cusers / update' });
  onelogs.msg('debug', infos);

  if (infos.appId === undefined) {
    onelogs.msg('error', { msg: 'no appId available' });
    throw new Error('cusers / update /  no appId available');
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
      if (!validateReferer(currentReferer)) {
        onelogs.msg('error', { msg: 'referer not URL compliant', referer: currentReferer });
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

/**
 * Replaces and saves the API key of an existing user.
 *
 * @async
 * @param {object|null} user - Mongoose user document whose API key should be renewed.
 * @param {string} apiKey - New API key to assign to the user.
 * @returns {Promise<boolean|undefined>} `false` when the user is missing or saving fails, or
 * `undefined` when the API key is successfully saved.
 */
async function renewApiKey(user, apiKey) {
  onelogs.msg('info', { function: 'cusers / renewApiKey' });
  onelogs.msg('debug', user, apiKey);

  if (user === null) {
    onelogs.msg('error', { msg: 'User do not exist' });
    return false;
  }
  else {
    try {
      onelogs.msg('debug', { msg: `Saving ${user.appId} apiKey, hash : ${apiKey}` });
      user['apiKey'] = apiKey;
      await user.save();
    }
    catch (e) {
      onelogs.msg('debug', e);
      return false;
    }
  }
}

/**
 * Validates a user's credentials using their application ID and API key.
 *
 * Looks up the user by `appId` and verifies the supplied API key against the key stored for that
 * user. When the credential are valid, the user role is returned.
 *
 * @async
 * @param {string} appId - Application identifier used to find the user.
 * @param {string} apiKey - API key to validate.
 * @returns {Promise<string|null>} The user's role when the credentials are valid, or `null` when
 * the credentials are invalid, the user cannot be found, the model is unavailable, or validation
 * fails.
 */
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

/**
 * Retrieves a user from the Cuser collection by application ID.
 *
 * Searches for a single user whose `appId` matches the provided value.
 *
 * @async
 * @param {string} appId - Application identifier used to find the user.
 * @returns {Promise<object|null>} The matching user document, or `null` when the user is not
 * found, the model is unavailable, or the query fails.
 */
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

/**
 * Deletes a user from the Cuser collection by application ID.
 *
 * @async
 * @param {string} appId - Application identifier of the user to delete.
 * @returns {Promise<boolean|null>} `true` when a user is successfully deleted, `false` when no
 * matching user is found or the deletion fails, or `null` when the Cusers model is unavailable.
 */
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

/**
 * Retrieves paginated list of users from the Cusers collection.
 *
 * Uses the MongoDB gateway pagination mechanism with an `updatedAt` timestamp cursor.
 * When no field list is provided, a default set of non-sensitive user fields is returned.
 *
 * @async
 * @param {number} cursor - Timestamp in milliseconds used as the pagination  cursor.
 * @param {'olderFirst'|'newerFirst'} order - Pagination direction.
 * @param {string[]} fields - Fields to include in the returned documents.
 * @param {number} nbObjects - Maximum number of users to return.
 * @returns {Promise<Array<object>>} A page of users, or an empty array when the query fails.
 */
async function findPage(cursor, order, fields, nbObjects) {
  onelogs.msg('info', { function: 'cusers / findPage' });
  let objs = [];

  try {
    const requestedFields = Array.isArray(fields)
      ? fields
      : ['appId', 'role', 'referer', 'email', 'createdAt', 'updatedAt'];
    const safeFields = requestedFields.filter((field) => field !== 'apiKey');
    return await mdb.findPage(oneglobals.get('COLLECTION_CUSERS'), cursor, order, safeFields, nbObjects);
  }
  catch (e) {
    onelogs.msg('error', e);
  }

  return objs;
}

/**
 * Normalizes a referer URL by extracting its fully qualified domain name and optional port.
 *
 * Adds the `http://` scheme when the referer does not already specify an HTTP or HTTPS scheme.
 * Paths, query parameters, fragments, and other URL components are removed from the returned value.
 * @param {string} referer - Referer URL to normalize.
 * @returns {string} The normalized, lowercased, FQDN with its optional port, or an empty string when the
 * referer is missing or does not match the expected URL format.
 */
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

    return (fqdn + '' + (port ? ':' + port : '')).toLowerCase();
  }
  else {
    return '';
  }
}

/**
 * Check for valid referer
 *
 * @param {string} value - the referer string to validate
 * @returns {boolean} `true` when the referer is valid
 */
function validateReferer(value) {
  // vérifie si c'est une URL ou si localhost ou si ""
  const isLocalhost = /^(https?:\/\/)?localhost(:\d+)?(\/[^\s]*)?$/i.test(value);
  const isempty = value === '';
  return isempty || isLocalhost || validator.isURL(value);
}

export default {
  create,
  update,
  renewApiKey,
  validateCredentials,
  find,
  findPage,
  remove,
  cleanReferer,
  validateReferer,
};
