import express from 'express';
import util from 'util';
import { Buffer } from 'buffer';
import multer from 'multer';
import { validationResult, checkSchema, matchedData } from 'express-validator';

import s3GW from '../backend/s3-gw.js';
import onelogs from '../utils/onelogs.js';
import tr from '../jobs/tiles.js';
import kingpin from '../captchas/kingpin.js';

/**
 * @swagger
 * components:
 *   schemas:
 *     Tile:
 *       type: object
 *       required:
 *         - name
 *         - lastModified
 *         - etag
 *         - size
 *       properties:
 *         name:
 *           type: string
 *           description: |
 *             the S3 object name \
 *             captcha type Puzzle : \
 *               formatted like name-{01, 02, 03, 04}-{00, 01, 02, 03} \
 *               1/ name: location
 *               2/ position of tile: 01 Top-Left, 02 Top-Right, 03 Bottom-Right, 04 Bottom-Left
 *               3/ clockwise rotated by 90° => 00 = 0°, 01 = 90°, 02 = 180°, 03 = 270°
 *             captcha type Kingpin : \
 *               formatted like name-extract.png
 *         lastModified:
 *           type: string
 *           format: date-time
 *           description: last modified timestamp
 *         etag:
 *           type: string
 *           description: MD5 checksum Object
 *         size:
 *           type: number
 *           description: object size in octets
 *       example:
 *         name: Combs-la-ville-01-00.png
 *         lastModified: 2024-01-22T10:14:50.868Z
 *         etag: a553f3c8bf467f5aac76a910e1209572
 *         size: 66142
 */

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

/**
 * @swagger
 * /admin/tile:
 *   get:
 *     tags:
 *       - ADMIN API
 *     summary: get all tiles stored
 *     description: get all tiles stored in object storage
 *     security:
 *       - apiKey: []
 *         appId: []
 *     parameters:
 *       - in: query
 *         name: firstObject
 *         description: index of first object (1 indexed array)
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *       - in: query
 *         name: nbObjects
 *         description: number of objects to retrieve
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 20
 *     responses:
 *       200:
 *         description: tiles listing
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 tiles:
 *                   type: array
 *                   items:
 *                     $ref: "#/components/schemas/Tile"
 *                 nbObjects:
 *                   type: integer
 *                   description: number of objects in listing
 *                   example: 1
 *       400:
 *         $ref: "#/components/responses/400"
 *       403:
 *         $ref: "#/components/responses/403"
 *       500:
 *         $ref: "#/components/responses/500"
 */
tileRoute.get('/', checkSchema(tileGetSchema), async (req, res) => {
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
    `requesting tiles from # ${firstObject} of ${nbObjects} tiles`,
  );

  try {
    const theTiles = await s3GW.findAll(firstObject, nbObjects);
    if (theTiles !== null && theTiles !== undefined) {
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
});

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

/**
 * @swagger
 * /admin/tile:
 *   post:
 *     tags:
 *       - ADMIN API
 *     summary: Add a new tile
 *     description: Add / modify a new tile in S3 backend
 *     security:
 *       - apiKey: []
 *         appId: []
 *     requestBody:
 *       description: filename (in local file system) and object name for s3 creation / modification
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               id:
 *                 type: string
 *                 pattern: '^[\w-]+\.png$'
 *               fileName:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Successful added
 *       400:
 *         $ref: "#/components/responses/400"
 *       403:
 *         $ref: "#/components/responses/403"
 *       500:
 *         $ref: "#/components/responses/500"
 */
tileRoute.post(
  '/',
  upload.single('fileName'),
  checkSchema(tileIdSchema),
  async (req, res) => {
    onelogs.msg('verbose', 'tiles.post');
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
      locations: ['body'],
    });

    if (id === 'undefined') {
      onelogs.msg('debug', 'id undefined');
      status = 400;
      result.msg = 'no tile ID';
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
            result.objInfo = objInfo;
          }
          else {
            status = 500;
            result.msg = 'upload failed';
            onelogs.msg('error', result);
          }
        }
        catch (err) {
          onelogs.msg('error', err);
          status = 500;
          result.msg = 'upload failed';
        }
      }
      else {
        status = 400;
        result.msg = 'no image filename';
        onelogs.msg('error', result);
      }
    }

    onelogs.msg('debug', `result tiles.post: ${util.inspect(result)}`);
    return res.status(status).json(result);
  },
);

/**
 * @swagger
 * /admin/tile/{id}:
 *   get:
 *     tags:
 *       - ADMIN API
 *     summary: get a stored tile
 *     description: get a stored tile from object storage
 *     security:
 *       - apiKey: []
 *         appId: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: The tile id
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Buffer of PNG image
 *         content:
 *           image/png:
 *             schema:
 *               type: string
 *               format: binary
 *               example: buffer of PNG sprite
 *       400:
 *         $ref: "#/components/responses/400"
 *       403:
 *         $ref: "#/components/responses/403"
 *       500:
 *         $ref: "#/components/responses/500"
 */
tileRoute.get('/:id', checkSchema(tileIdSchema), async (req, res) => {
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
    const b = await s3GW.objectExists(id);
    if (!b) {
      status = 400;
      result.msg = `no Object ${id}`;
    }
    else {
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
  }
  catch (error) {
    result.msg = error;
    status = 500;
  }

  onelogs.msg('debug', `result tiles.getone: ${util.inspect(result)}`);
  return res.status(status).send(result);
});

/**
 * @swagger
 * /admin/tile/{id}/rotate/{angle}:
 *   get:
 *     tags:
 *       - ADMIN API
 *     summary: get a stored tile rotated
 *     description: get a stored tile from object storage, rotated by angle
 *     security:
 *       - apiKey: []
 *         appId: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: The tile id
 *         schema:
 *           type: string
 *       - name: angle
 *         in: path
 *         required: true
 *         description: angle of rotation
 *         schema:
 *           type: integer
 *           minimum: 0
 *           maximum: 360
 *     responses:
 *       200:
 *         description: Buffer of PNG image
 *         content:
 *           image/png:
 *             schema:
 *               type: string
 *               format: binary
 *               example: buffer of PNG sprite
 *       400:
 *         $ref: "#/components/responses/400"
 *       403:
 *         $ref: "#/components/responses/403"
 *       500:
 *         $ref: "#/components/responses/500"
 */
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

/**
 * @swagger
 * /admin/tile/reset:
 *   post:
 *     tags:
 *       - RESET API
 *     summary: Reset unused tiles
 *     description: Reset unuset tiles (tiles not referenced ba kingpins)
 *     security:
 *       - apiKey: []
 *         appId: []
 *     requestBody:
 *       description: reset parameters
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - all
 *             properties:
 *               full-no-remorse-no-regret:
 *                 type: boolean
 *                 example: false
 *     responses:
 *       200:
 *         description: tiles reseted
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 deletedTiles:
 *                   type: integer
 *                   description: number of tiles deleted
 *                   example: 24
 *                 msg:
 *                   type: string
 *                   example: "Kingpins reseted"
 *       400:
 *         $ref: "#/components/responses/400"
 *       403:
 *         $ref: "#/components/responses/403"
 *       500:
 *         $ref: "#/components/responses/500"
 */
tileRoute.post('/reset', checkSchema(tilesResetSchema), async (req, res) => {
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
    onelogs.msg('debug', 'paremeter full-no-remorse-no-regret not populated ?');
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
});

/**
 * @swagger
 * /admin/tile/{id}:
 *   delete:
 *     tags:
 *       - ADMIN API
 *     summary: Delete a a stored tile
 *     description: Delete a a stored tile
 *     security:
 *       - apiKey: []
 *         appId: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: The Id of the tile to delete
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: captcha deleted
 *       400:
 *         $ref: "#/components/responses/400"
 *       403:
 *         $ref: "#/components/responses/403"
 *       500:
 *         $ref: "#/components/responses/500"
 */
tileRoute.delete('/:id', checkSchema(tileIdSchema), async (req, res) => {
  onelogs.msg('verbose', 'tiles.delete tile');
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
    onelogs.msg('eeror', e);
    result.msg = 'Error : deleting object';
  }

  return res.status(status).send(result);
});

export default tileRoute;
