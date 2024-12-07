import express from 'express';
import util from 'util';
import { Buffer } from 'buffer';
import multer from 'multer';
import { validationResult, checkSchema, matchedData } from 'express-validator';

import s3GW from '../backend/s3-gw.js';
import onelogs from '../utils/onelogs.js';
import asyncMiddleware from '../utils/async-wrapper.js';
import tr from '../jobs/tiles.js';
import kingpin from '../captchas/kingpin.js';

const tileRoute = express.Router();

const tileGetSchema = {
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

const tileIdSchema = {
  id: {
    escape: true,
    notEmpty: {
      errorMessage: 'no id parameter',
    },
    matches: {
      options: [/^[\w-_]+\.png$/],
      errorMessage: 'parameter id inconsistant',
    },
    errorMessage: 'error parsing id parameter',
  },
};

const tileIdWithTestsValuesSchema = {
  id: {
    escape: true,
    notEmpty: {
      errorMessage: 'no id parameter',
    },
    matches: {
      options: [/^[\w-_]+\.png$/],
      errorMessage: 'parameter id inconsistant',
    },
    errorMessage: 'error parsing id parameter',
  },
  angle: {
    escape: true,
    notEmpty: {
      errorMessage: 'no angle parameter',
    },
    isInt: {
      min: 20,
      max: 340,
    },
    errorMessage: 'error parsing angle parameter',
  },
};

// parametre full-no-remorse-no-regret est uniquement là pour que la requête ne soit pas lancée par erreur...
const tilesResetSchema = {
  'full-no-remorse-no-regret': {
    escape: true,
    notEmpty: {
      errorMessage: 'no all parameter',
    },
    isBoolean: true,
    errorMessage: 'error parsing all parameter',
  },
};

tileRoute.use((req, res, next) => {
  onelogs.msg('debug', onelogs.fmtRequest(req));

  next();
});

tileRoute.get(
  '/',
  checkSchema(tileGetSchema),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'tiles.get');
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
      `requesting tiles from # ${firstObject} to ${nbObjects}`,
    );

    try {
      const theTiles = await s3GW.findAll(firstObject, nbObjects);
      if (theTiles !== null) {
        result.tiles = theTiles;
        result.nbObjects = theTiles.length;
        status = 200;
      }
      else {
        result.msg = 'unknown error';
        status = 500;
      }
    }
    catch (error) {
      onelogs.msg('error', error);
      result.msg = 'Internal server error';
      status = 500;
    }

    onelogs.msg('debug', `result tiles.get: ${util.inspect(result)}`);
    res.status(status).send(result);
  }),
);

const storage = multer.memoryStorage();
const multerConfig = {
  storage,
  limits: {
    fileSize: 1000000,
  },
  fileFilter(req, file, cb) {
    if (!file.originalname.match(/^[\w-_]+\.(png)$/)) {
      cb(new Error('Please upload a valid image file'));
    }
    cb(null, true);
  },
};
const upload = multer(multerConfig);

tileRoute.post(
  '/',
  upload.single('fileName'),
  checkSchema(tileIdSchema),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'tiles.post');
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

    const { id } = matchedData(req, {
      locations: ['body'],
    });

    if (id === 'undefined') {
      onelogs.msg('debug', 'id undefined');
      status = 400;
      result = 'no tile ID';
      onelogs.msg('error', result);
    }
    else {
      onelogs.msg('verbose', `object name: ${id}`);

      if (req.file) {
        onelogs.msg('debug', util.inspect(req.file));

        try {
          const objInfo = await s3GW.putObject(id, req.file.buffer);
          if (objInfo !== null) {
            onelogs.msg('debug', util.inspect(objInfo));
            status = 200;
            result = objInfo;
          }
          else {
            status = 500;
            result = 'upload failed';
            onelogs.msg('debug', result);
          }
        }
        catch (err) {
          onelogs.msg('debug', err);
          status = 500;
          result = err;
        }
      }
      else {
        status = 400;
        result = 'no image filename';
        onelogs.msg('error', result);
      }
    }

    onelogs.msg('debug', `result tiles.post: ${util.inspect(result)}`);
    return res.status(status).json(result);
  }),
);

tileRoute.get(
  '/:id',
  checkSchema(tileIdSchema),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'tiles.get tile');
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

    const { id } = matchedData(req, {
      locations: ['params'],
    });

    onelogs.msg('debug', `id ${id}`);

    try {
      const buffer = await s3GW.getObject(id);
      if (!Buffer.isBuffer(buffer)) {
        result.msg = 'unknown error';
        status = 500;
      }
      else {
        res.type('image/png');
        status = 200;
        return res.status(status).send(buffer);
      }
    }
    catch (error) {
      result.msg = error;
      status = 500;
    }

    onelogs.msg('debug', `result tiles.getone: ${util.inspect(result)}`);
    return res.status(status).send(result);
  }),
);

tileRoute.get(
  '/:id/rotate/:angle',
  checkSchema(tileIdWithTestsValuesSchema),
  async (req, res) => {
    onelogs.msg('verbose', 'tiles.get tile with rotation');
    let status = 500;
    const result = {};
    let buffer = null;

    const validate = validationResult(req);

    if (!validate.isEmpty()) {
      onelogs.msg('error', validate.array());
      status = 400;
      result.msg = validate.array()[0].msg;
      res.status(status).send(result);
      return true;
    }

    const { id, angle } = matchedData(req, {
      locations: ['params'],
    });

    onelogs.msg('debug', `GET id ${id} with rotation ${angle}`);

    const challenge = {
      frontendId: id,
      backendId: id,
      angle,
    };

    try {
      buffer = await kingpin.getResource(challenge);
      if (!Buffer.isBuffer(buffer)) {
        result.msg = 'unknown error';
        status = 500;
      }
      else {
        res.type('image/png');
        status = 200;
        return res.status(status).send(buffer);
      }
    }
    catch (error) {
      result.msg = error;
      status = 500;
    }

    return res.status(status).send(result);
  },
);

tileRoute.post(
  '/reset',
  checkSchema(tilesResetSchema),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'tile/reset POST');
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

    const full = matchedData(req, {
      locations: ['body'],
    })['full-no-remorse-no-regret'];

    if (full !== 'true') {
      onelogs.msg(
        'debug',
        'paremeter full-no-remorse-no-regret not populated ?',
      );
      status = 400;
      result.msg = 'paremeter full-no-remorse-no-regret not populated ?';
      res.status(status).send(result);
      return true;
    }
    else {
      onelogs.msg(
        'debug',
        'paremeter full-no-remorse-no-regret populated to true, proceeding...',
      );
    }

    try {
      const rt = await tr.reset_tiles();
      if (rt !== null) {
        if (rt.ok) {
          status = 200;
          result.msg = 'tiles reseted';
          result.deletedTiles = rt.deletedTiles;
          result.linkedTiles = rt.linkedTiles;
        }
        else {
          status = 500;
          result.msg = 'error reseting tiles';
          result.deletedTiles = rt.deletedTiles;
          result.linkedTiles = rt.linkedTiles;
        }
      }
    }
    catch (err) {
      onelogs.msg('error', err);
    }

    res.status(status).json(result);
    return true;
  }),
);

tileRoute.delete(
  '/:id',
  checkSchema(tileIdSchema),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'tiles.delete tile');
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

    const { id } = matchedData(req, {
      locations: ['params'],
    });

    onelogs.msg('debug', `id ${id}`);

    try {
      const delStatus = await s3GW.deleteObject(id);
      if (delStatus) {
        status = 204;
        result.msg = `object ${id} suppressed`;
      }
      else {
        status = 400;
        result.msg = `Error : deleting object ${id} failed`;
      }
    }
    catch (e) {
      status = 500;
      result.msg = e;
    }

    return res.status(status).send(result);
  }),
);

export default tileRoute;
