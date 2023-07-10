import express from 'express';
import util from 'util';
import { validationResult, checkSchema } from 'express-validator';
import onelogs from '../utils/onelogs.js';
import asyncMiddleware from '../utils/async-wrapper.js';
import mdb from '../backend/mdb-gw.js';

const locations = express.Router();

locations.use((req, res, next) => {
  onelogs.msg('debug', onelogs.fmtRequest(req));

  next();
});

const locationsGetSchema = {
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

const locationsSchemaId = {
  id: {
    escape: true,
    notEmpty: {
      errorMessage: 'no ID parameter',
    },
    isLength: { options: { min: 24, max: 24 } },
    matches: {
      options: [/^[a-f0-9]*$/],
    },
  },
};

const locationsPostSchema = {
  name: {
    escape: true,
    notEmpty: {
      errorMessage: 'no name parameter',
    },
    errorMessage: 'error parsing name parameter',
  },
  x: {
    escape: true,
    notEmpty: {
      errorMessage: 'no x coordinate parameter',
    },
    isFloat: true,
    errorMessage: 'error parsing x coordinates',
  },
  y: {
    escape: true,
    notEmpty: {
      errorMessage: 'no y coordinate parameter',
    },
    isFloat: true,
    errorMessage: 'error parsing y coordinates',
  },
  ids: {
    escape: true,
    notEmpty: {
      errorMessage: 'no ids parameter',
    },
    isArray: {
      options: { min: 4, max: 4 },
    },
  },
  'ids.*': {
    escape: true,
    isString: true,
  },
  hashes: {
    escape: true,
    notEmpty: {
      errorMessage: 'no hashes parameter',
    },
    isArray: {
      options: { min: 4, max: 4 },
    },
    errorMessage: 'error parsing hashes parameter',
  },
  'hashes.*': {
    escape: true,
    // isHash: { algorithm: 'sha256' },
    isLength: { options: { min: 64, max: 64 } },
    matches: {
      options: [/^[a-f0-9]*$/],
    },
    errorMessage: 'non SHA256 elements in hashes',
  },
  context: {
    escape: true,
    notEmpty: {
      errorMessage: 'no context parameter',
    },
    errorMessage: 'error parsing context parameter',
  },
  hashContext: {
    escape: true,
    notEmpty: {
      errorMessage: 'no hashContext parameter',
    },
    // isHash: { options: { algorithm: 'sha256' }},
    isLength: { options: { min: 64, max: 64 } },
    matches: {
      options: [/^[a-f0-9]*$/],
    },
    errorMessage: 'non SHA256 in hashContext',
  },
};

locations.get('/', checkSchema(locationsGetSchema), asyncMiddleware(async (req, res) => {
  onelogs.msg('verbose', 'locations.get');
  let status;
  const result = { locations: [], msg: '' };

  const validate = validationResult(req);

  if (!validate.isEmpty()) {
    onelogs.msg('error', validate.array());
    status = 403;
    result.msg = validate.array()[0].msg;
    res.status(status).send(result);
    return true;
  }

  const { firstObject, nbObjects } = req.query;
  onelogs.msg('debug', `requesting object # ${firstObject} to ${nbObjects}`);

  try {
    result.locations = await mdb.findAll('locations', firstObject, nbObjects);
    status = 200;
    if (result.locations === null) {
      result.msg = 'no object';
    }
    else {
      result.msg = `nbObjects: ${result.locations.length}`;
    }
  }
  catch (err) {
    status = 500;
    onelogs.msg('verbose', err);
    result.msg = 'internal server error';
  }

  onelogs.msg('debug', `result locations.get: ${util.inspect(result)}`);
  res.status(status).send(result);
  return true;
}));

locations.post('/', checkSchema(locationsPostSchema), asyncMiddleware(async (req, res) => {
  onelogs.msg('verbose', 'locations.post');
  let status;
  const result = { msg: '', id: 0 };

  onelogs.msg('debug', onelogs.fmtRequest(req));

  const validate = validationResult(req);

  if (!validate.isEmpty()) {
    onelogs.msg('error', validate.array());
    status = 403;
    result.msg = validate.array()[0].msg;
    res.status(status).send(result);
    return true;
  }

  try {
    const id = await mdb.putObject('locations', req.body);
    if (id !== null) {
      status = 200;
      result.msg = 'upload success';
      result.id = id;
      onelogs.msg('debug', result.msg);
    }
    else {
      status = 500;
      result.msg = 'upload failed';
      onelogs.msg('debug', result.msg);
    }
  }
  catch (err) {
    onelogs.msg('debug', err);
    status = 500;
    result.msg = err;
  }

  onelogs.msg('debug', `result locations.post: ${util.inspect(result)}`);
  res.status(status).json(result);
  return true;
}));

locations.get('/:id', checkSchema(locationsSchemaId), asyncMiddleware(async (req, res) => {
  onelogs.msg('verbose', 'locations.get ID');
  let status;
  let result;

  onelogs.msg('debug', onelogs.fmtRequest(req));

  const validate = validationResult(req);

  if (!validate.isEmpty()) {
    onelogs.msg('error', validate.array());
    status = 403;
    result.msg = validate.array()[0].msg;
    res.status(status).send(result);
    return true;
  }

  const { id } = req.params;

  onelogs.msg('debug', `id : ${id}`);

  try {
    const loc = await mdb.getObject('locations', id);
    if (loc !== null) {
      result = loc;
      status = 200;
    }
    else {
      result = 'no object';
      status = 404;
    }
  }
  catch (error) {
    result = error;
    status = 500;
  }

  onelogs.msg('debug', `result locations.get id : ${util.inspect(result)}`);
  res.status(status).send(result);
  return true;
}));

// Delete a specific location
locations.delete('/:id', checkSchema(locationsSchemaId), asyncMiddleware(async (req, res) => {
  onelogs.msg('verbose', 'locations.delete id');
  let status;
  const result = { msg: '', id: 0 };

  onelogs.msg('debug', onelogs.fmtRequest(req));

  const validate = validationResult(req);
  if (!validate.isEmpty()) {
    onelogs.msg('error', validate.array());
    status = 403;
    result.msg = validate.array()[0].msg;
    res.status(status).send(result);
    return true;
  }

  const { id } = req.params;

  onelogs.msg('debug', `id : ${id}`);
  result.id = id;

  try {
    const delStatus = await mdb.deleteObject('locations', id);
    if (delStatus) {
      status = 200;
      result.msg = 'location deleted';
    }
    else {
      status = 404;
      result.msg = 'deleting location failed';
    }
  }
  catch (e) {
    status = 500;
    result.msg = e;
  }

  res.status(status).send(result);
  return true;
}));

// Delete all locations
locations.delete('/', asyncMiddleware(async (req, res) => {
  onelogs.msg('verbose', 'locations.delete all');
  let status;
  let result;

  onelogs.msg('debug', onelogs.fmtRequest(req));

  try {
    const delStatus = await mdb.deleteAllObjects('locations');
    if (delStatus >= 0) {
      status = 200;
      result = { deleted: delStatus };
    }
    else {
      status = 404;
      result = 'deleting locations objects failed';
    }
  }
  catch (e) {
    status = 500;
    result = e;
  }

  res.status(status).send(result);
  return true;
}));

export default locations;
