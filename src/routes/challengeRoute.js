import express from 'express';
import { validationResult, checkSchema, matchedData } from 'express-validator';
import validator from 'validator';
import util from 'util';
import onelogs from '../utils/onelogs.js';
import tokens from '../utils/tokens.js';
import oneglobals from '../utils/oneglobals.js';
import { Buffer } from 'buffer';
import mdb from '../backend/mdb-gw.js';
import cusers from '../backend/cusers.js';
import { Challenge } from '../captchas/Challenge.js';
import sessions from '../captchas/sessions.js';

// TODO : swagger, ajouter dynamiquement les types dans l'enum de challenge
const challenge = express.Router();

// middleware de debug
challenge.use((req, res, next) => {
  onelogs.msg('debug', req);
  next();
});

const challengesTypes = await Challenge.getChallengesTypes();

// falsy permet d'accepter un referer existant mais vide.
const optionalReferer = {
  in: ['headers'],
  optional: { options: { values: 'falsy' } },
  custom: {
    options: (value) => {
      // vérifie si c'est une URL ou si localhost ou si ""
      const isLocalhost = /^(https?:\/\/)?localhost(:\d+)?(\/[^\s]*)?$/i.test(value);
      const isempty = value === '';
      return isempty || isLocalhost || validator.isURL(value);
    },
  },
  errorMessage: 'error parsing referer parameter',
};

const getChallengeSchema = {
  type: {
    escape: true,
    notEmpty: {
      errorMessage: 'no challenge type',
    },
    isIn: {
      options: [challengesTypes],
    },
    errorMessage: 'error parsing type parameter',
  },
  referer: optionalReferer,
};

const challengeAttemptSchema = {
  challengeId: {
    escape: true,
    notEmpty: {
      errorMessage: 'no challenge ID',
    },
    isString: true,
    matches: {
      options: /^eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0\.\./,
    },
    // isLength: { options: { min: 266, max: 512} },
    isLength: {
      options: {
        max: 512,
      },
    },
    errorMessage: 'error parsing token parameter',
  },
  value: {
    optional: false,
    isBase64: true,
  },
  referer: optionalReferer,
};

const challengeValidationSchema = {
  challengeId: {
    escape: true,
    notEmpty: {
      errorMessage: 'no challenge ID',
    },
    isString: true,
    matches: {
      options: /^eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0\.\./,
    },
    // isLength: { options: { min: 266, max: 512} },
    isLength: {
      options: {
        max: 512,
      },
    },
    errorMessage: 'error parsing token parameter',
  },
};

const challengeResourceSchema = {
  challengeId: {
    escape: true,
    notEmpty: {
      errorMessage: 'no challenge ID',
    },
    isString: true,
    matches: {
      options: /^eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0\.\./,
    },
    // isLength: { options: { min: 266, max: 512} },
    isLength: {
      options: {
        max: 512,
      },
    },
    errorMessage: 'error parsing token parameter',
  },
  referer: optionalReferer,
};

const getReferer = (req) => {
  const { referer } = matchedData(req, { locations: ['headers'] });
  return (referer && cusers.cleanReferer(referer)) || null;
};

/**
 * Creates a new challenge session and returns its challenge token.
 *
 * Validates the requested challenge type and referer, creates a challenge and session, generates a
 * signed and encrypted challenge token, and associates the token with the session when not running
 * in fallback mode.
 *
 * @route GET /
 * @param {import('express').Request} req - Express request containing the challenge type in the
 * query string and the referer in the request headers.
 * @param {import('express').Response} res - Express response used to return the generated
 * challenge identifier or an error.
 * @returns {Promise<boolean>} Resolves to `true` after the HTTP response has been sent.
 */
challenge.get('/', checkSchema(getChallengeSchema), async (req, res) => {
  onelogs.msg('info', { function: 'challenge.get' });
  const result = {};
  let status = 500;

  const validate = validationResult(req);

  if (!validate.isEmpty()) {
    onelogs.msg('error', { msg: validate.array() });
    status = 400;
    result.msg = validate.array()[0].msg;
    res.status(status).send(result);
    return true;
  }
  try {
    const { type } = matchedData(req, { locations: ['query'] });
    const referer = getReferer(req);

    onelogs.msg('debug', { msg: `requesting challenge type ${type} from ${referer}` });

    let challenge = await Challenge.makeChallenge(type);
    let currSession = await sessions.create(type, req.realIp, referer, challenge);

    if (!currSession) {
      throw new Error('no challenge available');
    }

    const payload = {
      time: currSession.begin,
      type: 'challenge',
      session: currSession._id.toString(),
    };

    onelogs.msg('debug', { msg: ' currSesssion payload : ' });
    onelogs.msg('debug', payload);

    const challengeId = await tokens.generateToken(payload, oneglobals.get('TOKEN_LIFETIME'));
    onelogs.msg('debug', 'challengeID payload : ' + util.inspect(payload));
    onelogs.msg('debug', 'challengeID lifetime : ' + oneglobals.get('TOKEN_LIFETIME'));
    onelogs.msg('debug', 'challengeID from /challenge : ' + challengeId);
    if (!challengeId) {
      status = 500;
      result.msg = 'no tokenization available';
      onelogs.msg('error', { msg: 'tokens.generateToken error' });
      return res.status(status).send(result);
    }

    if (oneglobals.getFallbackMode()) {
      status = 200;
      result.challengeId = challengeId;
    }
    else {
      const doc = await sessions.add_challenge(currSession._id.toString(), challengeId);
      if (doc === null) {
        status = 500;
        result.msg = 'internal server error';
      }
      else {
        status = 200;
        result.challengeId = doc.challengeId;
      }
    }
  }
  catch (err) {
    onelogs.msg('error', err);
    status = 500;
    result.msg = 'no challenge available';
  }

  res.status(status).send(result);
  return true;
});

/**
 * Retrieves the resource associated with a challenge.
 *
 * Validates and decrypts the challenge token, retrieves the corresponding session, verifies the
 * request referer and IP address against the session, and obtains the challenge resource and its
 * content type from the challenge implementation.
 *
 * @route GET /:challengeId
 * @param {import('express').Request} req - Express request containing the challenge token in the
 * route parameters and the referer in the request headers.
 * @param {import('express').Response} res - Express response used to return the challenge resource
 * or an error.
 * @returns {Promise<import('express').Response>} Returns the Express response containing the challenge resource or an error.
 */
challenge.get('/:challengeId', checkSchema(challengeResourceSchema), async (req, res) => {
  onelogs.msg('info', { function: 'challenge.get ressource' });
  const result = {};
  let status = 500;

  const validate = validationResult(req);

  if (!validate.isEmpty()) {
    status = 400;
    result.msg = validate.array()[0].msg;
    onelogs.msg('error', { msg: validate.array() });
    return res.status(status).send(result);
  }
  try {
    const { challengeId } = matchedData(req, { locations: ['params'] });
    const referer = getReferer(req);

    const payload = await tokens.readToken(challengeId);
    if (!payload) {
      status = 400;
      result.msg = 'Challenge ID parsing error';
      onelogs.msg('error', { msg: result.msg });
      return res.status(status).send(result);
    }

    onelogs.msg('debug', { payload: payload });

    let session = {};
    // gestion fallbackMode
    if (oneglobals.get('FALLBACKMODE') && Object.hasOwn(oneglobals.getFallbackModeConfig().captchas, payload.session)) {
      let challenge = await Challenge.getFallbackChallenge(
        oneglobals.getFallbackModeConfig().captchas[payload.session].type,
        payload.session,
      );
      session = {
        captcha: {
          type: oneglobals.getFallbackModeConfig().captchas[payload.session].type,
          challenge: challenge,
        },
        _id: payload.session,
        ip: req.realIp,
        success: false,
        attempts: 0,
        available: true,
        begin: payload.time,
        end: null,
        referer: referer,
        visited: false,
        challengeId: challengeId,
        response: null,
      };
    }
    else {
      session = await mdb.getObject(oneglobals.get('COLLECTION_SESSIONS'), payload.session);
    }

    if (session === null) {
      status = 400;
      result.msg = 'Bad Request';
      onelogs.msg('error', { msg: `no session id ${payload.session} available` });
      return res.status(status).send(result);
    }
    if ((session.referer || null) !== referer) {
      status = 400;
      result.msg = 'Bad Request';
      onelogs.msg('error', { msg: `no matching for referer: ${session.referer} != ${referer}` });
      return res.status(status).send(result);
    }
    if (session.ip !== req.realIp) {
      status = 400;
      result.msg = 'Bad Request';
      onelogs.msg('error', { msg: `no matching for IP: ${session.ip} != ${req.realIp}` });
      return res.status(status).send(result);
    }

    onelogs.msg('debug', { msg: `${util.inspect(session)}` });

    const resource = await Challenge.getRessource(session.captcha.type, session.captcha.challenge);
    const ressourcetype = await Challenge.getRessourceType(session.captcha.type);

    onelogs.msg('debug', { msg: `Ressource : ${util.inspect(resource)}` });
    onelogs.msg('debug', { msg: `RessourceType : ${util.inspect(ressourcetype)}` });

    if (resource === null) {
      status = 400;
      result.msg = 'no data available';
      onelogs.msg('error', { msg: result.msg });
    }
    else {
      status = 200;
      res.type(ressourcetype);
      return res.status(status).send(resource);
    }
  }
  catch (error) {
    status = 500;
    onelogs.msg('error', error);
    result.msg = 'service unavailable';
  }

  return res.status(status).send(result);
});

/**
 * Tests a submitted solution against a challenge.
 *
 * Validates the challenge token, decodes the Base64-encoded challenge response, retrieves the
 * associated session, verifies the request referer and IP address, and delegates the answer
 * verification to the challenge implementation.
 *
 * The session is updated with the result when running outside fallback mode.
 *
 * @route GET /:challengeId/attempt
 * @param {import('express').Request} req - Express request containing the challenge token in the
 * route parameters, the Base64-encoded response in the query string, and the referer in the
 * request headers.
 * @param {import('express').Response} res - Express response used to return the challenge
 * verification result or an error.
 * @returns {Promise<import('express').Response>} Returns the Express response containing the
 * verification result.
 */
challenge.get('/:challengeId/attempt', checkSchema(challengeAttemptSchema), async (req, res) => {
  onelogs.msg('info', { function: 'challenge.attempt' });
  const result = {};
  let status = 500;

  const validate = validationResult(req);

  if (!validate.isEmpty()) {
    onelogs.msg('error', { msg: validate.array() });
    status = 400;
    result.msg = validate.array()[0].msg;
    res.status(status).send(result);
    return true;
  }
  try {
    const { challengeId } = matchedData(req, { locations: ['params'] });
    const { value } = matchedData(req, { locations: ['query'] });
    const referer = getReferer(req);

    const base64Buffer = Buffer.from(value, 'base64');
    const stringBase64Decoded = base64Buffer.toString();
    const infos = JSON.parse(stringBase64Decoded);
    onelogs.msg('debug', { msg: `infos : ${util.inspect(infos)}` });

    const payload = await tokens.readToken(challengeId);
    if (!payload) {
      status = 400;
      result.msg = 'Challenge ID parsing error';
      onelogs.msg('error', result);
      return res.status(status).send(result);
    }

    onelogs.msg('debug', { msg: `payload: ${util.inspect(payload)}` });

    let session = null;

    // gestion fallbackMode
    if (oneglobals.get('FALLBACKMODE') && Object.hasOwn(oneglobals.getFallbackModeConfig().captchas, payload.session)) {
      let challenge = await Challenge.getFallbackChallenge(
        oneglobals.getFallbackModeConfig().captchas[payload.session].type,
        payload.session,
      );
      session = {
        captcha: {
          type: oneglobals.getFallbackModeConfig().captchas[payload.session].type,
          challenge: challenge,
        },
        _id: payload.session,
        ip: req.realIp,
        success: false,
        attempts: 0,
        available: true,
        begin: payload.time,
        end: null,
        referer: referer,
        visited: false,
        challengeId: challengeId,
        response: null,
      };
    }
    else {
      session = await mdb.getObject(oneglobals.get('COLLECTION_SESSIONS'), payload.session);
      if (session === null) {
        onelogs.msg('error', { msg: `no session id ${payload.session} available` });
        status = 400;
        result.msg = 'Bad Request';
        return res.status(status).send(result);
      }
    }

    if ((session.referer || null) !== referer) {
      result.msg = 'no data available';
      status = 400;
      onelogs.msg('error', { msg: `no matching for referer: ${session.referer} != ${referer}` });
      return res.status(status).send(result);
    }

    if (session.ip !== req.realIp) {
      result.msg = 'no data available';
      status = 400;
      onelogs.msg('error', { msg: `no matching for IP: ${session.ip} != ${req.realIp}` });
      return res.status(status).send(result);
    }

    // vérification du challenge
    const isHuman = await Challenge.testChallenge(session.captcha.type, session.captcha.challenge, infos);
    if (isHuman === null) {
      result.msg = 'captcha type unavailable';
      status = 400;
      onelogs.msg('error', { msg: 'no data available' });
      return res.status(status).send(result);
    }

    onelogs.msg('debug', { msg: `Ressource : ${util.inspect(isHuman)}` });

    // Mise à jour session
    let test = 0;
    if (oneglobals.get('FALLBACKMODE') && Object.hasOwn(oneglobals.getFallbackModeConfig().captchas, payload.session)) {
      test = isHuman ? 1 : 0;
    }
    else {
      test = await sessions.update(payload.session, req.realIp, referer, infos, isHuman);
    }

    onelogs.msg('debug', { msg: `challenge test : ${test}` });

    if (test === 1) {
      status = 200;
      result.result = true;
      result.msg = 'is human';
    }
    else if (test === 0) {
      status = 200;
      result.result = false;
      result.msg = 'not human';
    }
    else if (test > 1) {
      status = 200;
      result.result = false;
      result.msg = 'too much attempts';
    }
    else {
      // test === null or undefined
      status = 500;
      result.msg = 'internal server error';
    }
  }
  catch (err) {
    onelogs.msg('error', err);
    status = 500;
    result.msg = 'no challenge available';
  }

  return res.status(status).json(result);
});

/**
 * Validates the completion state of a challenge session.
 *
 * Validates and decrypts the challenge token, identifies the associated session, verifies the
 * session referer (only when the session has one) against the application's registered referers,
 * then binds the session to the application. The first validating application owns it.
 *
 * In fallback mode, the challenge is considered valid immediately.
 *
 * @route GET /:challengeId/validation
 * @param {import('express').Request} req - Express request containing the challenge token in the
 * route parameters and the requesting application identifier in the `x-app-id` header.
 * @param {import('express').Response} res - Express response used to return the challenge
 * validation result or an error.
 * @returns {Promise<import('express').Response>} Returns the Express response containing the
 * challenge validation result.
 */
challenge.get('/:challengeId/validation', checkSchema(challengeValidationSchema), async (req, res) => {
  onelogs.msg('info', { function: 'challenge.validation' });
  const result = {};
  let status = 500;

  const validate = validationResult(req);

  if (!validate.isEmpty()) {
    onelogs.msg('error', { msg: validate.array() });
    status = 400;
    result.msg = validate.array()[0].msg;
    res.status(status).send(result);
    return true;
  }
  try {
    const { challengeId } = matchedData(req, { locations: ['params'] });
    const appId = matchedData(req, { locations: ['headers'] })['x-app-id'];

    onelogs.msg('debug', { msg: `appID: ${util.inspect(appId)}` });

    const payload = await tokens.readToken(challengeId);
    if (!payload) {
      status = 400;
      result.msg = 'Challenge ID parsing error';
      onelogs.msg('error', result);
      return res.status(status).send(result);
    }

    onelogs.msg('debug', { msg: `payload: ${util.inspect(payload)}` });

    if (oneglobals.get('FALLBACKMODE') && Object.hasOwn(oneglobals.getFallbackModeConfig().captchas, payload.session)) {
      result.result = true;
      result.msg = {};
      status = 200;
    }
    else {
      const session = await sessions.read(payload.session);
      const user = appId ? await cusers.find(appId) : null;

      if (!session || !user) {
        result.result = false;
        result.msg = 'Bad Request';
        return res.status(400).json(result);
      }

      // referer: only enforced when the session has one
      const sessionReferer = session.referer || null;
      if (sessionReferer !== null && !user.referer.includes(sessionReferer)) {
        onelogs.msg('error', { msg: `different referers : ${sessionReferer} <> ${user.referer}` });
        result.result = false;
        result.msg = 'Application unknown';
        return res.status(400).json(result);
      }

      // ownership: the first application to validate claims the session
      const owned = await sessions.bind(payload.session, appId);
      if (owned === null) {
        onelogs.msg('error', { msg: `session ${payload.session} already bound to another application, not ${appId}` });
        result.result = false;
        result.msg = 'Application unknown';
        return res.status(400).json(result);
      }

      result.result = session.success;
      result.msg = { ...session, appId: owned.appId };
      status = 200;
    }
  }
  catch (err) {
    onelogs.msg('error', err);
    status = 500;
    result.msg = 'no challenge available';
  }

  return res.status(status).json(result);
});

export default challenge;
