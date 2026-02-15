import express from 'express';
import { validationResult, checkSchema, matchedData } from 'express-validator';

import onelogs from '../utils/onelogs.js';
import mdb from '../backend/mdb-gw.js';
import oneglobals from '../utils/oneglobals.js';
import { findPage, sessionPagingSchema } from '../middlewares/paging.js';

const sessionRoute = express.Router();

sessionRoute.use((req, res, next) => {
  onelogs.msg('debug', req);

  next();
});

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

sessionRoute.get('/', checkSchema(sessionPagingSchema), async (req, res) => {
  onelogs.msg('info', { function: 'session.get' });
  let status;
  let result = {};

  onelogs.msg('debug', req);

  const validate = validationResult(req);

  if (!validate.isEmpty()) {
    onelogs.msg('error', { msg: validate.array() });
    status = 400;
    result.msg = validate.array()[0].msg;
    res.status(status).send(result);
    return true;
  }

  let collection = oneglobals.get('COLLECTION_SESSIONS');

  let { paginated, cursor, order, fields, nbObjects } = matchedData(req, {
    locations: ['query'],
  });

  if (fields === undefined) {
    fields = [
      'captcha',
      'ip',
      'success',
      'attempts',
      'available',
      'begin',
      'end',
      'referer',
      'visited',
      'challengeId',
      'response',
      'createdAt',
      'updatedAt',
    ];
    onelogs.msg('debug', `fields undefined forcing to session / ${fields}`);
  }

  try {
    result = await findPage(collection, paginated, cursor, order, fields, nbObjects);
    status = 200;
  }
  catch (err) {
    status = 500;
    onelogs.msg('error', err);
    result.msg = 'internal server error';
    res.status(status).send(result);
    return true;
  }

  onelogs.msg('debug', { msg: 'result cusers.get', result });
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
