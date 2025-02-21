import express from 'express';
import util from 'util';
import { validationResult, checkSchema, matchedData } from 'express-validator';

import onelogs from '../utils/onelogs.js';
import mdb from '../backend/mdb-gw.js';
import oneglobals from '../utils/oneglobals.js';
import rs from '../jobs/sessions.js';

const sessionRoute = express.Router();

sessionRoute.use((req, res, next) => {
  onelogs.msg('debug', onelogs.fmtRequest(req));

  next();
});

const sessionGetSchema = {
  firstObject: {
    notEmpty: {
      errorMessage: 'no parameter firstObject',
    },
    escape: true,
    isInt: {
      options: {
        min: 1,
      },
      errorMessage: 'parameter firstObject error',
    },
  },
  nbObjects: {
    notEmpty: {
      errorMessage: 'no parameter nbObjects',
    },
    escape: true,
    isInt: {
      options: {
        min: 1,
        max: 20,
      },
      errorMessage: 'parameter nbObjects not in 1..20',
    },
  },
};

/*const challengeIdSchema = {
  challengeId: {
    escape: true,
    notEmpty: {
      errorMessage: 'no challenge token',
    },
    isString: true,
    matches: {
      options: /^eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0\.\./,
    },
    isLength: { options: { min: 266, max: 266 } },
    errorMessage: 'error parsing token parameter',
  },
};*/

const sessionIdSchema = {
  sessionId: {
    escape: true,
    notEmpty: {
      errorMessage: 'no mongo Id',
    },
    isString: true,
    errorMessage: 'error parsing mongo ObjectID parameter',
  },
};

const sessionResetSchema = {
  'full-no-remorse-no-regret': {
    escape: true,
    notEmpty: {
      errorMessage: 'no all parameter',
    },
    isBoolean: true,
    errorMessage: 'error parsing all parameter',
  },
  begin: {
    optional: true,
    escape: true,
    isISO8601: { strict: true, strictSeparator: true },
    errorMessage: 'error parsing begin Date - Time parameter',
  },
  end: {
    optional: true,
    escape: true,
    isISO8601: { strict: true, strictSeparator: true },
    errorMessage: 'error parsing begin Date - Time parameter',
  },
};

sessionRoute.get('/', checkSchema(sessionGetSchema), async (req, res) => {
  onelogs.msg('verbose', 'session.get');
  let status = 500;
  const result = {};

  const validate = validationResult(req);

  if (!validate.isEmpty()) {
    onelogs.msg('error', validate.array());
    status = 400;
    result.msg = validate.array()[0].msg;
    res.status(status).send(result);
    return true;
  }

  const { firstObject, nbObjects } = matchedData(req, {
    locations: ['query'],
  });
  onelogs.msg(
    'debug',
    `requesting sessions from # ${firstObject} of ${nbObjects} objects`,
  );

  try {
    result.sessions = await mdb.findAll(
      oneglobals('COLLECTION_SESSIONS'),
      firstObject,
      nbObjects,
    );
    status = 200;
    if (result.sessions === null || result.sessions === undefined) {
      result.msg = 'no object';
    }
    else {
      result.nbObjects = result.sessions.length;
    }
  }
  catch (err) {
    status = 500;
    onelogs.msg('error', err);
    result.msg = 'internal server error';
  }

  onelogs.msg('debug', `result sessions.get: ${util.inspect(result)}`);
  res.status(status).send(result);
  return true;
});

sessionRoute.get(
  '/:sessionId',
  checkSchema(sessionIdSchema),
  async (req, res) => {
    onelogs.msg('verbose', 'session.get sessionId');
    let status = 500;
    const result = {};

    const validate = validationResult(req);

    if (!validate.isEmpty()) {
      onelogs.msg('error', validate.array());
      status = 400;
      result.msg = validate.array()[0].msg;
      res.status(status).send(result);
      return true;
    }

    const { sessionId } = matchedData(req, {
      locations: ['params'],
    });

    try {
      const doc = await mdb.getObject(
        oneglobals('COLLECTION_SESSIONS'),
        sessionId,
      );
      onelogs.msg('debug', `session read: ${util.inspect(doc)}`);
      if (doc !== null) {
        result.session = doc;
        status = 200;
      }
      else {
        result.msg = 'no object';
        status = 404;
      }
    }
    catch (error) {
      onelogs.msg('error', error);
      result.msg = 'service unvailable';
      status = 500;
    }

    return res.status(status).send(result);
  },
);

sessionRoute.delete(
  '/:sessionId',
  checkSchema(sessionIdSchema),
  async (req, res) => {
    onelogs.msg('verbose', 'sessionRoute.delete sessionId');
    let status = 500;
    let result = {};

    const validate = validationResult(req);

    if (!validate.isEmpty()) {
      onelogs.msg('error', validate.array());
      status = 400;
      result.msg = validate.array()[0].msg;
      res.status(status).send(result);
      return true;
    }

    const { sessionId } = matchedData(req, {
      locations: ['params'],
    });

    if (sessionId === undefined || sessionId === '' || sessionId === null) {
      onelogs.msg('error', 'deleting unavailable challengeId');
      status = 400;
      result.msg = 'no challengeId parameter available';
      res.status(status).send(result);
      return true;
    }
    try {
      const deleted = await mdb.deleteObjectById(
        oneglobals('COLLECTION_SESSIONS'),
        sessionId,
      );
      if (deleted) {
        status = 204;
        result.msg = `${sessionId} deleted`;
      }
      else {
        status = 404;
        result.msg = `${sessionId} not found`;
      }
    }
    catch (err) {
      onelogs.msg('error', err);
      status = 500;
      result.msg = 'error deleting session';
      res.status(status).json(result);
      return true;
    }

    return res.status(status).send(result);
  },
);

sessionRoute.delete(
  '/:sessionId',
  checkSchema(sessionIdSchema),
  async (req, res) => {
    onelogs.msg('verbose', 'sessionRoute.delete sessionId');
    let status = 500;
    let result = {};

    const validate = validationResult(req);

    if (!validate.isEmpty()) {
      onelogs.msg('error', validate.array());
      status = 400;
      result.msg = validate.array()[0].msg;
      res.status(status).send(result);
      return true;
    }

    const { sessionId } = matchedData(req, {
      locations: ['params'],
    });

    if (sessionId === undefined || sessionId === '' || sessionId === null) {
      onelogs.msg('error', 'deleting unavailable sessionId');
      status = 400;
      result.msg = 'no sessionId parameter available';
      res.status(status).send(result);
      return true;
    }
    try {
      const deleted = await mdb.deleteObjectById(sessionId);
      if (deleted) {
        status = 204;
        result.msg = `${sessionId} deleted`;
      }
      else {
        status = 404;
        result.msg = `${sessionId} not found`;
      }
    }
    catch (err) {
      onelogs.msg('error', err);
      status = 500;
      result.msg = 'error deleting session';
      res.status(status).json(result);
      return true;
    }

    return res.status(status).send(result);
  },
);

sessionRoute.post(
  '/reset',
  checkSchema(sessionResetSchema),
  async (req, res) => {
    onelogs.msg('verbose', 'session/reset POST');
    let status = 500;
    const result = {};

    onelogs.msg('debug', onelogs.fmtRequest(req));

    const validate = validationResult(req);

    if (!validate.isEmpty()) {
      onelogs.msg('error', validate.array());
      status = 400;
      result.msg = validate.array()[0].msg;
      res.status(status).send(result);
      return true;
    }

    let full = matchedData(req, {
      locations: ['body'],
    })['full-no-remorse-no-regret'];
    const { begin, end } = matchedData(req, {
      locations: ['body'],
    });

    if (full === 'true') {
      full = true;
    }
    else if (full === 'false') {
      full = false;
    }
    else {
      onelogs.msg('error', 'full is not available');
      status = 400;
      result.msg = 'full is not available';
      res.status(status).send(result);
      return true;
    }

    onelogs.msg(
      'debug',
      `Resting : all: ${full} / from : ${begin} to :  ${end}`,
    );

    try {
      const sr = await rs.reset_sessions(full, begin, end);
      onelogs.msg('debug', `sr: ${util.inspect(sr)}`);
      if (sr !== null) {
        status = 200;
        result.msg = 'sessions reseted';
        result.deletedSessions = sr.deletedSessions;
      }
    }
    catch (err) {
      onelogs.msg('error', err);
    }

    res.status(status).json(result);
    return true;
  },
);

export default sessionRoute;
