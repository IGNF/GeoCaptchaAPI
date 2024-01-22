/**
 * @openapi
 * components:
 *   schemas:
 *     Tile:
 *       type: object
 *       required:
 *         - id
 *         - data
 *       properties:
 *         id:
 *           type: string
 *           description: |
 *             the S3 object name \
 *             formatted like Location <location_name>-{01, 02, 03, 04} \
 *             clockwise rotated by 90° => 01 == 0°, 02 == 90°, 03 = 180°, 04 = 270°
 *         data: png image uploaded in S3 Object
 *       example:
 *         id: Nantes-01.png
 *         data: data uploaded
 */
import express from 'express';
import util from 'util';
import Buffer from 'buffer';
import multer from 'multer';
import s3GW from '../backend/s3-gw.js';
import onelogs from '../utils/onelogs.js';
import asyncMiddleware from '../utils/async-wrapper.js';

const tiles = express.Router();

const storage = multer.memoryStorage();
const multerConfig = {
  storage,
  limits: {
    fileSize: 1000000,
  },
  fileFilter(req, file, cb) {
    if (!file.originalname.match(/\.(png)$/)) {
      cb(new Error('Please upload a valid image file'));
    }
    cb(null, true);
  },
};
const upload = multer(multerConfig);

tiles.use((req, res, next) => {
  onelogs.msg('debug', onelogs.fmtRequest(req));

  next();
});

/**
 * @openapi
 * /tiles:
 *   get:
 *     summary: Retrieve a list of tiles
 *     description: Retrieve a list of tiles from index (zero based array) firstObject of nbObjects.
*/
tiles.get('/', asyncMiddleware(async (req, res) => {
  onelogs.msg('verbose', 'tiles.get');
  let status;
  let result;
  let firstObject = 0;
  let nbObjects = 0;

  if (req.query.firstObject !== 'undefined') {
    firstObject = req.query.firstObject;
  }

  if (req.query.nbObjects !== 'undefined') {
    nbObjects = req.query.nbObjects;
  }

  if (nbObjects > 20) {
    result = 404;
    status = 'nbObjects not between 1 and 20';
    onelogs.msg('verbose', status);
    res.status(status).send(result);
  }

  try {
    const theTiles = await s3GW.findAll(firstObject, nbObjects);
    if (theTiles !== null) {
      result = theTiles;
      status = 200;
    }
    else {
      result = 'unknown error';
      status = 500;
    }
  }
  catch (error) {
    result = error;
    status = 500;
  }

  onelogs.msg('debug', `result tiles.get: ${util.inspect(result)}`);
  res.status(status).send(result);
}));

/**
 * @openapi
 * /tiles:
 *   post:
 *     summary: Upload a tile
 *     description: Upload a image file to tile
*/
tiles.post('/', upload.single('image_filename'), asyncMiddleware(async (req, res) => {
  onelogs.msg('verbose', 'tiles.post');
  let status;
  let result;

  onelogs.msg('debug', onelogs.fmtRequest(req));

  const { id } = req.body;

  if (id === 'undefined') {
    onelogs.msg('debug', 'id undefined');
    status = 404;
    result = 'no tile ID';
    onelogs.msg('error', result);
  }
  else {
    onelogs.msg('debug', 'id defined');
    onelogs.msg('verbose', `id: ${id}`);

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
      status = 404;
      result = 'no image filename';
      onelogs.msg('error', result);
    }
  }

  onelogs.msg('debug', `result tiles.post: ${util.inspect(result)}`);
  return res.status(status).json(result);
}));

/**
 * @openapi
 * /tiles/{id}:
 *   get:
 *     summary: Retrieve a tile
 *     description: Retrieve a tile identified by id.
*/
tiles.get('/:id', asyncMiddleware(async (req, res) => {
  onelogs.msg('verbose', 'tiles.get tile');
  let status;
  let result;

  onelogs.msg('debug', onelogs.fmtRequest(req));

  const { id } = req.params;
  onelogs.msg('debug', `id ${id}`);

  try {
    const bufferArray = await s3GW.getObject(id);
    if (bufferArray !== null) {
      result = Buffer.concat(bufferArray);
      res.type('image/png');
      res.attachment(`${id}.png`);
      status = 200;
    }
    else {
      result = 'unknown error';
      status = 500;
    }
  }
  catch (error) {
    result = error;
    status = 500;
  }

  onelogs.msg('debug', `result tiles.getone: ${util.inspect(result)}`);
  res.status(status).send(result);
}));

/**
 * @openapi
 * /tiles/{id}:
 *   delete:
 *     summary: Delete a tile
 *     description: Delete a tile identified by id.
*/
tiles.delete('/:id', asyncMiddleware(async (req, res) => {
  onelogs.msg('verbose', 'tiles.delete tile');
  let status;
  let result;

  onelogs.msg('debug', onelogs.fmtRequest(req));

  const { id } = req.params;
  onelogs.msg('debug', `id : ${id}`);

  try {
    const delStatus = await s3GW.deleteObject(id);
    if (delStatus) {
      status = 200;
      result = { id };
    }
    else {
      status = 404;
      result = `Error : deleting object ${id} failed`;
    }
  }
  catch (e) {
    status = 500;
    result = e;
  }

  return res.status(status).json(result);
}));

export default tiles;
