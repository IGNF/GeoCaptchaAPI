/**
 * @openapi
 * components:
 *   schemas:
 *     Coordinates:
 *       type: object
 *       required:
 *         - x
 *         - y
 *       properties:
 *         x:
 *           type: number
 *           format: double
 *           description: Longitude (decimals formatted) in WGS84 system (https://epsg.io/4326)
 *         y:
 *           type: number
 *           format: double
 *           description: Latitude (decimals formatted) in WGS84 system (https://epsg.io/4326)
 *     Puzzle:
 *       type: object
 *       description: puzzle captcha
 *       required:
 *         - pieces
 *         - context
 *       properties:
 *         pieces:
 *           type: array
 *           items:
 *             type: string
 *           minItems: 4
 *           maxItems: 4
 *           description: paths of puzzle pieces
 *         context:
 *           type: string
 *           description: path of context puzzle
 *     Kingpin:
 *       type: object
 *       description: kingpin captcha
 *       required:
 *         - extract
 *       properties:
 *         extract:
 *           type: string
 *           description: path of extract image of location
 *     Location:
 *       type: object
 *       required:
 *         - name
 *         - coordinates
 *         - puzzle
 *         - kingpin
 *       properties:
 *         name:
 *           type: string
 *           description: Location name
 *         coordinates:
 *           description: Location coordinates
 *           type: object
 *           schema:
 *             $ref: '#/components/schemas/Coordinates'
 *         puzzle:
 *           description: Location puzzle captcha
 *           type: object
 *           schema:
 *             $ref: '#/components/schemas/Puzzle'
 *         kingpin:
 *           description: Location kingpin captcha
 *           type: object
 *           schema:
 *             $ref: '#/components/schemas/Kingpin'
 *       example:
 *         name: Nantes
 *         coordinates:
 *           x: 47.216595
 *           y: -1.553642
 *         puzzle:
 *           pieces: ['Nantes-01.png', 'Nantes-02.png', 'Nantes-03.png', 'Nantes-04.png']
 *           context: 'Nantes-context.png'
 *         kingpin:
 *           extract: 'Nantes-base.png'
 */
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

const locationsSchemaName = {
  id: {
    escape: true,
    notEmpty: {
      errorMessage: 'no name parameter',
    },
    matches: {
      options: [/^[\w\d-]*$/],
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

/**
 * @openapi
 * /locations:
 *   get:
 *     summary: Retrieve a list of locations
 *     description: Retrieve a list of location (array 1-indexed) from firstObject of nbObjects
 *     tags:
 *       - 'ADMIN API'
 *     security:
 *       - appKey: []
 *         appId:  []
 *     parameters:
 *       - in: query
 *         name: firstObject
 *         description: index of first object (1 indexed array)
 *         schema:
 *           type: integer
 *           minimum: 0
 *           required: true
 *       - in: query
 *         name: nbObjects
 *         description: number of objects to retrieve
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 20
 *           required: true
 *     responses:
 *       200:
 *         description: locations listing
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 locations:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Location'
 *                 msg:
 *                   type: string
 *                   description: number of objects in listing
 *                   example: 'nbObjects: 1'
 *       500:
 *         description: server error
 *       404:
 *         description: error in parameters
 */
locations.get(
  '/',
  checkSchema(locationsGetSchema),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'locations.get');
    let status;
    const result = {};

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
        result.nbObjects = result.locations.length;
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
  }),
);

/**
 * @openapi
 * /locations:
 *   post:
 *     summary: Populate or modify a location
 *     description: Populate a location or modify it (name based id of location used)
 *     tags:
 *       - 'ADMIN API'
 *     security:
 *       - appKey: []
 *         appId:  []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Location'
 *     responses:
 *       200:
 *         description: objects listing
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 msg:
 *                   type: string
 *                   enum: ['upload success']
 *                 id:
 *                   type: string
 *                   description: Id of inserted location
 *       500:
 *         description: server error
 *       403:
 *         description: request body empty
 *       404:
 *         description: error in request body
 */
locations.post(
  '/',
  checkSchema(locationsPostSchema),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'locations.post');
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
  }),
);

/**
 * @openapi
 * /locations/{id}:
 *   get :
 *     summary: Retrieve a location
 *     description: Retrieve a location
 *     tags:
 *       - 'ADMIN API'
 *     security:
 *       - appKey: []
 *         appId:  []
 *     parameters:
 *       - in: path
 *         name: id
 *         description: location Id
 *         schema:
 *           type: string
 *           required: true
 *     responses:
 *       200:
 *         description: object fields
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 location:
 *                   type: object
 *                   description: object description
 *                   $ref: '#/components/schemas/Location'
 *                 msg:
 *                   type: string
 *                   enum: ['location deleted']
 *                   description: Id of deleted object

*       500:
 *         description: server error
 *       403:
 *         description: request body empty
 *       404:
 *         description: error in request body
 *         example: no object
 */
locations.get(
  '/:id',
  checkSchema(locationsSchemaName),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'locations.get name');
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

    const { id } = req.params;

    onelogs.msg('debug', `id : ${id}`);

    try {
      const loc = await mdb.findObject('locations', id);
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

    onelogs.msg('debug', `result locations.get id : ${util.inspect(result)}`);
    res.status(status).send(result);
    return true;
  }),
);

/**
 * @openapi
 * /locations/{id}:
 *   delete:
 *     summary: Delete a location
 *     description: Delete a location identified by id.
 *     tags:
 *       - 'ADMIN API'
 *     security:
 *       - appKey: []
 *         appId:  []
 *     parameters:
 *       - in: path
 *         name: id
 *         description: tile Id
 *         schema:
 *           type: string
 *           required: true
 *     responses:
 *       200:
 *         description: object Id deleted
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                   description: Id of deleted object
 *                 msg:
 *                   type: string
 *                   enum: ['location deleted']
 *                   description: Id of deleted object
 *       403:
 *         description: error parsing parameters
 *       404:
 *         description: object not found
 *         example:
 *           {
 *              "msg": "deleting location failed",
 *              "id": "Combs-la-ville"
 *           }
 *       500:
 *         description: server error
 */
locations.delete(
  '/:id',
  checkSchema(locationsSchemaName),
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'locations.delete name');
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
  }),
);

locations.delete(
  '/',
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'locations.delete all');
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
      result = 'deleting locations objects failed';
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

export default locations;
