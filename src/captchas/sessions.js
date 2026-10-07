import util from 'util';

import onelogs from '../utils/onelogs.js';
import oneglobals from '../utils/oneglobals.js';
import mdb from '../backend/mdb-gw.js';

/**
 * Creates a new captcha session.
 *
 * Builds the initial session state from the captcha type, client information, and associated
 * challenge. In fallback mode, the session is stored directly without being persisted to MongoDB.
 * Otherwise, the session is tared in the configured sessions collection.
 *
 * @async
 * @param {string} type - Captcha challenge type.
 * @param {string} ip - Origin IP address of the client.
 * @param {string} referer - Referer of the client application.
 * @param {object|null} challenge - Challenge associated with the session.
 * @returns {Promise<object|null>} The created session, or `null` if the challenge is missing or
 * the session cannot be created.
 */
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
    // client has sent a good response on first attempt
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
    data._id = challenge.id;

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

/**
 * Checks whether the configured honeypot field indicates suspicious activity.
 *
 * A honeypot is considered inactive when the configured field exists in the submitted information
 * and contains an empty string. A missing or non-empty field is considered an activated honeypot.
 *
 * @param {object} infos - Request parameters submitted by the client.
 * @returns {boolean} `true` if the honeypot is activated, otherwise `false`.
 */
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

/**
 * Associates a challenge with an existing captcha session.
 *
 * Retrieves the session identified by `sessionId`, updates its `challengeId`, and persists the
 * modified session in MongoDB.
 *
 * @param {string} sessionId - Identifier of the captcha session.
 * @param {string} challengeId - Identifier of the challenge to associate.
 * @returns {Promise<Object|null>} The result of the session update, or `null` if te session cannot
 * be retrieved or updated.
 */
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

/**
 * Updates a captcha session with a response attempt.
 *
 * Records the submitted response and increments the session attempt counter.
 * On the first attempt, the session is marked unavailable, client information is updated, and the
 * honeypot status is evaluated before determining whether the session succeeds. Subsequent
 * attempts are rejected as excessive attempts and return the current attempt count.
 *
 * @async
 * @param {string} id - Captcha session identifier.
 * @param {string} ip - Origin IP address of the client.
 * @param {string} referer - Referer of the client application.
 * @param {object} infos - Parameters submitted by the client.
 * @param {boolean|number} isHuman - Indicates whether the request is considered human before the
 * honeypot check.
 * @returns {Promise<number|null>} `0` for an unsuccessful first attempt, `1` for a successful
 * first attempt, a value greater than `1` for subsequent attempts, or `null` if the session cannot
 * be retrieved or updated.
 */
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

/**
 * Reads the public information of a captcha session.
 *
 * Retrieves the session, extracts the field intended for the client, marks these session as
 * visited, and persists that state change.
 *
 * @async
 * @param {string} id - Captcha session identifier.
 * @returns {Promise<object|null>} The public session information, or `null` id the session cannot
 * be retrieved or marked as visited.
 */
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
    appId: doc.appId ?? null,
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

/**
 * Bind a captcha session to an application.
 *
 * Assigns the session `appId` only when the session is currently unbound or is already bound to
 * the same application. This makes the operation idempotent and ensures that the first application
 * to bind the session retains ownership.
 *
 * If the session does not exist or is already bound to another application, no document is
 * returned. Errors from the model lookup or database operation are intentionally not caught so
 * that the caller can handle them.
 *
 * @async
 * @param {string} id - Captcha session identifier.
 * @param {string} appId - Identifier of the application to bind to the session.
 * @returns {Promise<object|null>} The bound session, or `null` if the session does not exist or is
 * already bound to another application.
 * @throws {Error} If the sessions model cannot be retrieved or the database operation fails.
 */
async function bind(id, appId) {
  onelogs.msg('info', { function: 'session / bind' });

  const Model = await mdb.getModel(oneglobals.get('COLLECTION_SESSIONS'));
  if (Model === null) {
    throw new Error('session / bind / no sessions model available');
  }

  const filter = {
    _id: id,
    $or: [{ appId: null }, { appId }],
  };

  const update = {
    $set: { appId },
  };

  return Model.findOneAndUpdate(filter, update, { new: true });
}

export default { create, update, read, add_challenge, bind };
