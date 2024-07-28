import express from 'express';
import util from 'util';
import { validationResult, checkSchema, matchedData } from 'express-validator';

import onelogs from '../utils/onelogs.js';
import asyncMiddleware from '../utils/async-wrapper.js';
import mdb from '../backend/mdb-gw.js';
import kingpin from '../captchas/kingpin.js';
import geocoding from '../geopf/geocoding.js';
import Coordinates from '../geopf/coordinates.js';
import wmts from '../geopf/wmts.js';
import s3Gw from '../backend/s3-gw.js';

const captcha = express.Router();

captcha.use((req, res, next) => {
  onelogs.msg('debug', onelogs.fmtRequest(req));
  
  next();
});

const captchaGetSchema = {
  type: {
    escape: true,
    notEmpty: {
      errorMessage: 'no challenge type',
    },
    isIn: { options: [['kingpin', 'quiz']] },
    errorMessage: 'error parsing type parameter',
  },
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

const captchaSchemaName = {
  captchaId: {
    escape: true,
    notEmpty: {
      errorMessage: 'no name parameter',
    },
    matches: {
      options: [/^[\w-]*$/],
    },
  },
};

const captchaPostSchema = {
  name: {
    escape: true,
    notEmpty: {
      errorMessage: 'no name parameter',
    },
    matches: {
      options: [/^[\w-]*$/],
    },
  },
  toponym: {
    escape: true,
    notEmpty: {
      errorMessage: 'no toponym parameter',
    },
    isLength: { options: { min: 10, max: 100 } },
  },
};

const kingpinPostSchema = {
  'id': {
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
  'zipcode': {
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
  'x': {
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
  'y': {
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
  'z': {
    escape: true,
    notEmpty: {
      errorMessage: 'no Tile matrix parameter',
    },
    isInt: {
      options: {
        min: 1,
        max: 21
      },
      errorMessage: 'Tile matrix must be between 1 and 21',
    },
    errorMessage: 'error parsing z parameter',
  },
  'mode': {
    escape: true,
    notEmpty: {
      errorMessage: 'no mode',
    },
    isIn: {
      options: [['ortho', 'scan']],
      errorMessage: 'modes available : ortho or scan',
    },
    errorMessage: 'error parsing mode parameter',
  },
  'ok': {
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

captcha.get(
  '/',
  checkSchema(captchaGetSchema),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'captcha.get');
    let status;
    const result = {};
    
    const validate = validationResult(req);
    
    if (!validate.isEmpty()) {
      onelogs.msg('error', validate.array());
      status = 405;
      result.msg = validate.array()[0].msg;
      res.status(status).send(result);
      return true;
    }
    
    const { type, firstObject, nbObjects } = req.query;
    onelogs.msg('debug', `requesting ${type} captchas from # ${firstObject} to ${nbObjects}`);
    
    if (type === 'kingpin') {
      try {
        result.captcha = await mdb.findAll('kingpins', firstObject, nbObjects);
        status = 200;
        if (result.captcha === null) {
          result.msg = 'no object';
        }
        else {
          result.nbObjects = result.captcha.length;
        }
      }
      catch (err) {
        status = 500;
        onelogs.msg('verbose', err);
        result.msg = 'internal server error';
      }
    }
    else {
      status = 200;
      result.msg = 'no object';
    }
    
    onelogs.msg('debug', `result captcha.get: ${util.inspect(result)}`);
    res.status(status).send(result);
    return true;
  }),
);

/*captcha.post(
  '/',
  checkSchema(captchaPostSchema),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'captcha.post');
    let status = 500;
    const result = {};
    
    onelogs.msg('debug', onelogs.fmtRequest(req));
    
    const validate = validationResult(req);
    
    if (!validate.isEmpty()) {
      onelogs.msg('error', validate.array());
      status = 403;
      result.msg = validate.array()[0].msg;
      res.status(status).send(result);
      return true;
    }
    
    const { name, toponym } = matchedData(req, ['body']);
    result.name = name;
    
    // geocoding
    let tileCoord = null;
    try {
      const coord = await geocoding.search(toponym);
      if (coord instanceof Coordinates) {
        tileCoord = wmts.getCR(TILE_MATRIX, coord);
        if (!Array.isArray(tileCoord) || tileCoord.length !== 2) {
          onelogs.msg('error', 'Geocoding error');
          onelogs.msg('debug', `name: ${name} / Coordinates: ${tileCoord}`);
          tileCoord = null;
        }
      }
    }
    catch (err) {
      onelogs.msg('error', `name: ${name} / Coordinates: ${tileCoord}`);
      onelogs.msg('error', `Geocoding error: ${err}`);
      return null;
    }
    
    if (tileCoord === null) {
      result.msg = 'geocoding error';
      res.status(status).json(result);
      return true;
    }
    else {
      result.coordinates = { x: tileCoord[0], y: tileCoord[1] };
    }
    
    // kingpin captcha
    {
      let baseImage = null;
      try {
        baseImage = await kingpin.mkBaseImage(tileCoord);
      }
      catch (err) {
        onelogs.msg('error', err);
        baseImage = null;
      }
      
      const imageId = `${name}-base.png`;
      
      if (baseImage === null) {
        status = 500;
        result.msg = 'WMTS request failed';
        res.status(status).json(result);
        return true;
      }
      else {
        result.kingpin = { extract: imageId };
      }
      
      // store kingpin objects
      let obj = null;
      try {
        obj = await s3Gw.putObject(imageId, baseImage);
      }
      catch (err) {
        onelogs.msg('error', err);
      }
      
      if (obj === null) {
        status = 500;
        result.msg = 'Objects service unavailable';
        res.status(status).json(result);
        return true;
      }
    }
    
    // puzzle captcha
    {
      // TODO
    }
    
    // store location
    try {
      const doc = await mdb.putObject('locations', result);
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
    
    onelogs.msg('debug', `result captcha.post: ${util.inspect(result)}`);
    status = 201;
    result.msg = 'location added or updated';
    res.status(status).json(result);
    return true;
  }),
);*/

captcha.post(
  '/kingpin',
  checkSchema(kingpinPostSchema),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'captcha/kingping POST');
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

    const { id, zipcode, x, y, z, mode, ok } = matchedData(req, 'body');
    
    if (ok === '0') {
      status = 400;
      result.msg = 'captcha is marked as ko';
      res.status(status).send(result);
      return true;
    }
    else if (ok === '1') {
      onelogs.msg('debug', 'validated captcha');
    }
    else {
      status = 400;
      result.msg = 'error parsig ok property';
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
      [backendImage, frontendImage] = await kingpin.mkBaseImage(tileCoord, infos.tileMatrix, infos.mode);
    }
    catch (err) {
      onelogs.msg('error', err);
      status = 500;
      result.msg = 'WMTS request failed';
      res.status(status).json(result);
      return true;
    }
    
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
    
    // store kingpin captcha
    try {
      const doc = await mdb.putObject('kingpins', infos);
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
 
    onelogs.msg('debug', `captcha.post document: ${util.inspect(infos)}`);
    status = 201;
    result.msg = 'captcha added or updated';
    res.status(status).json(result);
    return true;
  })
);

captcha.get(
  '/:captchaId',
  checkSchema(captchaSchemaName),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'captcha.get name');
    let status;
    const result = {};
    
    onelogs.msg('debug', onelogs.fmtRequest(req));
    
    const validate = validationResult(req);
    
    if (!validate.isEmpty()) {
      onelogs.msg('error', validate.array());
      status = 403;
      result.msg = validate.array()[0].msg;
      res.status(status).send(result);
      return true;
    }
    
    const { captchaId } = matchedData(req, { locations: ['params'] });
    
    onelogs.msg('debug', `id : ${captchaId}`);
    
    try {
      const loc = await mdb.findObject('locations', captchaId);
      onelogs.msg('debug', `findObject result: ${util.inspect(loc)}`);
      if (loc !== null) {
        result.location = loc;
        status = 200;
      }
      else {
        result.msg = 'no object';
        status = 404;
      }
    }
    catch (error) {
      result.msg = error;
      status = 500;
    }
    
    onelogs.msg('debug', `result captcha.get id : ${util.inspect(result)}`);
    res.status(status).send(result);
    return true;
  }),
);

captcha.delete(
  '/:captchaId',
  checkSchema(captchaSchemaName),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'captcha.delete name');
    let status;
    const result = {};
    
    onelogs.msg('debug', onelogs.fmtRequest(req));
    
    const validate = validationResult(req);
    if (!validate.isEmpty()) {
      onelogs.msg('error', validate.array());
      status = 403;
      result.msg = validate.array()[0].msg;
      res.status(status).send(result);
      return true;
    }
    
    const { captchaId } = matchedData(req, { locations: ['params'] });
    
    onelogs.msg('debug', `id : ${captchaId}`);
    result.captchaId = captchaId;
    
    try {
      const delStatus = await mdb.deleteObject('locations', captchaId);
      if (delStatus) {
        status = 204;
        result.msg = 'captcha deleted';
      }
      else {
        status = 404;
        result.msg = 'captcha deletion failed';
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

captcha.delete(
  '/',
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'captcha.delete all');
    onelogs.msg('verbose', 'deactivated');
    const status = 200;
    const result = { msg: 'not deleting...' };
    
    onelogs.msg('debug', onelogs.fmtRequest(req));
    
    /*
    try {
      const delStatus = await mdb.deleteAllObjects('locations');
      if (delStatus >= 0) {
        status = 200;
        result = { deleted: delStatus };
      }
      else {
        status = 404;
        result = 'deleting captcha objects failed';
      }
    }
    catch (e) {
      status = 500;
      result = e;
    }
    */
    
    res.status(status).send(result);
    return true;
  }),
);

export default captcha;
