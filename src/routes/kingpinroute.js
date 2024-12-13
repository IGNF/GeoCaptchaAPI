import express from 'express';
import util from 'util';
import { validationResult, checkSchema, matchedData } from 'express-validator';

import onelogs from '../utils/onelogs.js';
import oneglobals from '../utils/oneglobals.js';
import asyncMiddleware from '../utils/async-wrapper.js';
import mdb from '../backend/mdb-gw.js';
import kingpin from '../captchas/kingpin.js';
import s3Gw from '../backend/s3-gw.js';

import rk from '../jobs/kingpins.js';

const kingpinRoute = express.Router();

kingpinRoute.use((req, res, next) => {
  onelogs.msg('debug', onelogs.fmtRequest(req));
  next();
});

const kingpinGetSchema = {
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

const kingpinSchemaName = {
  kingpinId: {
    escape: true,
    notEmpty: {
      errorMessage: 'no name parameter',
    },
    matches: {
      options: [/^[\w-]*$/],
    },
  },
};

const kingpinPostSchema = {
  id: {
    escape: true,
    notEmpty: {
      errorMessage: 'no id parameter',
    },
    isInt: {
      options: {
        min: 1,
        max: 99000,
      },
      errorMessage: 'parameter id lower than 1 or greater than 100 000',
    },
    errorMessage: 'error parsing id parameter',
  },
  zipcode: {
    escape: true,
    notEmpty: {
      errorMessage: 'no zipcode parameter',
    },
    matches: {
      options: [/^\d{5}$/],
      errorMessage: 'zipcode is 5 digits code',
    },
    isLength: {
      options: { min: 5, max: 5 },
      errorMessage: 'zipcode is 5 digits code',
    },
    errorMessage: 'error parsing zipcode parameter',
  },
  x: {
    escape: true,
    notEmpty: {
      errorMessage: 'no Tile column parameter',
    },
    isInt: {
      options: {
        min: 0,
      },
      errorMessage: 'Tile colum must be positive',
    },
    errorMessage: 'error parsing x parameter',
  },
  y: {
    escape: true,
    notEmpty: {
      errorMessage: 'no Tile row parameter',
    },
    isInt: {
      options: {
        min: 0,
      },
      errorMessage: 'Tile row must be positive',
    },
    errorMessage: 'error parsing y parameter',
  },
  z: {
    escape: true,
    notEmpty: {
      errorMessage: 'no Tile matrix parameter',
    },
    isInt: {
      options: {
        min: 1,
        max: 21,
      },
      errorMessage: 'Tile matrix must be between 1 and 21',
    },
    errorMessage: 'error parsing z parameter',
  },
  mode: {
    escape: true,
    notEmpty: {
      errorMessage: 'no mode',
    },
    isIn: {
      options: [['ortho', 'scan', 'plan|ortho', 'plan|scan', 'plan-sur-plan']],
      errorMessage:
        'modes available : ortho, scan, plan|ortho , plan|scan, plan-sur-plan',
    },
    errorMessage: 'error parsing mode parameter',
  },
  ok: {
    escape: true,
    notEmpty: {
      errorMessage: 'no ok parameter',
    },
    isIn: {
      options: [['0', '1']],
      errorMessage: 'ok availability : 0 or 1',
    },
    errorMessage: 'error parsing ok parameter',
  },
};

const kingpinResetSchema = {
  'reset-inactive-only': {
    escape: true,
    notEmpty: {
      errorMessage: 'no all parameter',
    },
    isBoolean: true,
    errorMessage: 'error parsing all parameter',
  },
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

kingpinRoute.get(
  '/',
  checkSchema(kingpinGetSchema),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'kingpin.get');
    let status;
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
      `requesting kingpins from # ${firstObject} to ${nbObjects}`,
    );

    try {
      result.kingpin = await mdb.findAll(
        oneglobals('COLLECTION_KINGPINS'),
        firstObject,
        nbObjects,
      );
      status = 200;
      if (result.kingpin === null) {
        result.msg = 'no object';
      }
      else {
        result.nbObjects = result.kingpin.length;
      }
    }
    catch (err) {
      status = 500;
      onelogs.msg('verbose', err);
      result.msg = 'internal server error';
    }

    onelogs.msg('debug', `result kingpin.get: ${util.inspect(result)}`);
    res.status(status).send(result);
    return true;
  }),
);

kingpinRoute.post(
  '/',
  checkSchema(kingpinPostSchema),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'kingpin/kingping POST');
    let status = 500;
    const result = {};
    const infos = {};

    onelogs.msg('debug', onelogs.fmtRequest(req));

    const validate = validationResult(req);

    if (!validate.isEmpty()) {
      onelogs.msg('error', validate.array());
      status = 400;
      result.msg = validate.array()[0].msg;
      res.status(status).send(result);
      return true;
    }

    const { id, zipcode, x, y, z, mode, ok } = matchedData(req, {
      locations: ['body'],
    });

    if (ok === '0') {
      status = 200;
      result.msg = 'kingpin is marked as ko';
      res.status(status).send(result);
      return true;
    }
    else if (ok === '1') {
      onelogs.msg('debug', 'validated kingpin');
    }
    else {
      status = 400;
      result.msg = 'error parsing ok property';
      res.status(status).send(result);
      return true;
    }

    infos.name = `${id}-${zipcode}`;
    infos.tileCoord = {
      x,
      y,
    };
    infos.tileMatrix = z;
    infos.mode = mode;

    const tileCoord = [x, y];

    let backendImage = null;
    let frontendImage = null;
    try {
      [backendImage, frontendImage] = await kingpin.mkBaseImage(
        tileCoord,
        infos.tileMatrix,
        infos.mode,
      );
    }
    catch (err) {
      onelogs.msg('error', err);
      status = 500;
      result.msg = 'WMTS request failed';
      res.status(status).json(result);
      return true;
    }

    onelogs.msg('debug', 'mkBaseImage succedeed');

    infos.backendId = `${infos.name}-backend.png`;
    infos.frontendId = `${infos.name}-frontend.png`;

    // store kingpin images
    try {
      await s3Gw.putObject(infos.backendId, backendImage);
      await s3Gw.putObject(infos.frontendId, frontendImage);
    }
    catch (err) {
      onelogs.msg('error', err);
      status = 500;
      result.msg = 'Objects service unavailable';
      res.status(status).json(result);
      return true;
    }

    // store kingpin kingpin
    try {
      const doc = await mdb.putObject(oneglobals('COLLECTION_KINGPINS'), infos);
      if (doc === null) {
        status = 500;
        result.msg = 'db service unavailable';
        res.status(status).json(result);
        return true;
      }
    }
    catch (err) {
      onelogs.msg('error', err);
      status = 500;
      result.msg = 'db service unavailable';
      res.status(status).json(result);
      return true;
    }

    onelogs.msg('debug', `kingpin.post document: ${util.inspect(infos)}`);
    status = 201;
    result.msg = 'kingpin added or updated';
    res.status(status).json(result);
    return true;
  }),
);

kingpinRoute.post(
  '/reset',
  checkSchema(kingpinResetSchema),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'kingpin/reset POST');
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

    // timestamps used for reseting if full-no-remorse-no-regret is false
    const { begin, end } = matchedData(req, {
      locations: ['body'],
    });

    // full used for reseting all kingpins
    let full = matchedData(req, {
      locations: ['body'],
    })['full-no-remorse-no-regret'];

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

    // inactive constraint : limits reseting to inactive kingpins
    let inactive = matchedData(req, {
      locations: ['body'],
    })['reset-inactive-only'];

    if (inactive === 'true') {
      inactive = true;
    }
    else if (inactive === 'false') {
      inactive = false;
    }
    else {
      onelogs.msg('error', `inactive state is not available : ${inactive}`);
      status = 400;
      result.msg = 'inactive state is not available';
      res.status(status).send(result);
      return true;
    }

    onelogs.msg(
      'debug',
      `Resting : all: ${full} / inactive: ${inactive} / from : ${begin} to :  ${end}`,
    );

    try {
      const kr = await rk.reset_kingpins(full, begin, end, inactive);
      if (kr !== null) {
        status = 200;
        result.msg = 'kingpins reseted';
        result.deletedKingpins = kr.deletedKingpins;
        result.deletedTiles = kr.deletedTiles;
      }
    }
    catch (err) {
      onelogs.msg('error', err);
    }

    res.status(status).json(result);
    return true;
  }),
);

kingpinRoute.get(
  '/:kingpinId',
  checkSchema(kingpinSchemaName),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'kingpin.get name');
    let status;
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

    const { kingpinId } = matchedData(req, { locations: ['params'] });

    onelogs.msg('debug', `id : ${kingpinId}`);

    try {
      const doc = await mdb.findObjectByName(
        oneglobals('COLLECTION_KINGPINS'),
        kingpinId,
      );
      onelogs.msg('debug', `findObjectByName result: ${util.inspect(doc)}`);
      if (doc !== null) {
        result.kingpin = doc;
        status = 200;
      }
      else {
        result.msg = 'no object';
        status = 400;
      }
    }
    catch (error) {
      result.msg = error;
      status = 500;
    }

    onelogs.msg('debug', `result kingpin.get id : ${util.inspect(result)}`);
    res.status(status).send(result);
    return true;
  }),
);

kingpinRoute.delete(
  '/:kingpinId',
  checkSchema(kingpinSchemaName),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'kingpin.delete name');
    let status;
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

    const { kingpinId } = matchedData(req, { locations: ['params'] });

    onelogs.msg('debug', `id : ${kingpinId}`);
    result.kingpinId = kingpinId;

    try {
      const delStatus = await mdb.deleteObjectByName(
        oneglobals('COLLECTION_KINGPINS'),
        kingpinId,
      );
      if (delStatus) {
        status = 204;
        result.msg = 'kingpin deleted';
      }
      else {
        status = 400;
        result.msg = 'kingpin deletion failed';
      }
    }
    catch (e) {
      status = 500;
      onelogs.msg('error', e);
      result.msg = 'Internal server error';
    }

    return res.status(status).send(result);
  }),
);

kingpinRoute.post(
  '/:kingpinId/deactivate',
  checkSchema(kingpinSchemaName),
  async (req, res) => {
    onelogs.msg('verbose', 'kingpin.deactivate name');
    let status;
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

    const { kingpinId } = matchedData(req, { locations: ['params'] });

    onelogs.msg('debug', `id for deactivation: ${kingpinId}`);
    result.kingpinId = kingpinId;

    try {
      const b = await mdb.deactivate(
        oneglobals('COLLECTION_KINGPINS'),
        kingpinId,
      );

      if (b === null) {
        status = 500;
        result.msg = 'server error';
      }
      else if (b === false) {
        status = 400;
        result.msg = 'no doc available';
      }
      else {
        status = 200;
        result.msg = 'kingpin deactivated';
      }
    }
    catch (err) {
      onelogs.msg('error', err);
      status = 500;
      result.msg = 'db service unavailable';
      res.status(status).json(result);
      return true;
    }

    return res.status(status).json(result);
  },
);

kingpinRoute.delete(
  '/',
  checkSchema(kingpinSchemaName),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'kingpin.delete all');
    onelogs.msg('verbose', 'deactivated');
    let status = 200;
    let result = {};

    onelogs.msg('debug', onelogs.fmtRequest(req));

    const validate = validationResult(req);
    if (!validate.isEmpty()) {
      onelogs.msg('error', validate.array());
      status = 400;
      result.msg = validate.array()[0].msg;
      res.status(status).send(result);
      return true;
    }

    const { kingpinId } = matchedData(req, { locations: ['params'] });

    try {
      const delStatus = await mdb.deleteObjectByName(
        oneglobals('COLLECTION_KINGPINS'),
        kingpinId,
      );
      if (delStatus >= 0) {
        status = 200;
        result = { deleted: delStatus };
      }
      else {
        status = 404;
        result = 'deleting kingpin objects failed';
      }
    }
    catch (e) {
      status = 500;
      result = e;
    }

    res.status(status).send(result);
    return true;
  }),
);

export default kingpinRoute;
