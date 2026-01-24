import express from 'express';
import util from 'util';
import { validationResult, checkSchema, matchedData } from 'express-validator';

import onelogs from '../utils/onelogs.js';
import mdb from '../backend/mdb-gw.js';
import oneglobals from '../utils/oneglobals.js';
//import rs from '../jobs/sessions.js';

const sessionRoute = express.Router();

sessionRoute.use((req, res, next) => {
  onelogs.msg('debug', req);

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

sessionRoute.get('/', checkSchema(sessionGetSchema), async (req, res) => {
  onelogs.msg('info', { function: 'session.get' });
  let status = 500;
  const result = {};

  const validate = validationResult(req);

  if (!validate.isEmpty()) {
    onelogs.msg('error', { msg: validate.array() });
    status = 400;
    result.msg = validate.array()[0].msg;
    res.status(status).send(result);
    return true;
  }

  const { firstObject, nbObjects } = matchedData(req, {
    locations: ['query'],
  });
  onelogs.msg('debug', { msg: `requesting sessions from # ${firstObject} of ${nbObjects} objects` });

  try {
    result.sessions = await mdb.findAll(oneglobals.get('COLLECTION_SESSIONS'), firstObject, nbObjects);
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

  onelogs.msg('debug', { msg: `result sessions.get: ${util.inspect(result)}` });
  res.status(status).send(result);
  return true;
});

sessionRoute.get('/:sessionId', checkSchema(sessionIdSchema), async (req, res) => {
  onelogs.msg('info', { function: 'session.get sessionId' });
  let status = 500;
  const result = {};

  const validate = validationResult(req);

  if (!validate.isEmpty()) {
    onelogs.msg('error', { msg: validate.array() });
    status = 400;
    result.msg = validate.array()[0].msg;
    res.status(status).send(result);
    return true;
  }

  const { sessionId } = matchedData(req, {
    locations: ['params'],
  });

  try {
    const doc = await mdb.getObject(oneglobals.get('COLLECTION_SESSIONS'), sessionId);
    onelogs.msg('debug', { 'session read': doc });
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
});

sessionRoute.delete('/:sessionId', checkSchema(sessionIdSchema), async (req, res) => {
  onelogs.msg('info', { function: 'sessionRoute.delete sessionId' });
  let status = 500;
  const result = {};

  const validate = validationResult(req);

  if (!validate.isEmpty()) {
    onelogs.msg('error', { msg: validate.array() });
    status = 400;
    result.msg = validate.array()[0].msg;
    res.status(status).send(result);
    return true;
  }

  const { sessionId } = matchedData(req, {
    locations: ['params'],
  });

  if (sessionId === undefined || sessionId === '' || sessionId === null) {
    onelogs.msg('error', { msg: 'deleting unavailable challengeId' });
    status = 400;
    result.msg = 'no challengeId parameter available';
    res.status(status).send(result);
    return true;
  }
  try {
    const deleted = await mdb.deleteObjectById(oneglobals.get('COLLECTION_SESSIONS'), sessionId);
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
});

export default sessionRoute;
