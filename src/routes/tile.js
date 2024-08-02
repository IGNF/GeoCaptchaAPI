import express from 'express';
import util from 'util';
import { Buffer } from 'buffer';
import multer from 'multer';
import sharp from 'sharp';

import s3GW from '../backend/s3-gw.js';
import onelogs from '../utils/onelogs.js';
import oneglobals from '../utils/oneglobals.js';
import asyncMiddleware from '../utils/async-wrapper.js';

const tile = express.Router();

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

tile.use((req, res, next) => {
  onelogs.msg('debug', onelogs.fmtRequest(req));

  next();
});

tile.get(
  '/',
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'tiles.get');
    let status = 500;
    const result = {};
    let firstObject = 0;
    let nbObjects = 0;

    if (req.query.firstObject !== 'undefined') {
      firstObject = req.query.firstObject;
    }
    else {
      status = 404;
      result.msg = 'firstObject undefined';
      onelogs.msg('verbose', result.msg);
      return res.status(status).send(result);
    }

    if (req.query.nbObjects !== 'undefined') {
      nbObjects = req.query.nbObjects;
    }
    else {
      status = 404;
      result.msg = 'nbObjects undefined';
      onelogs.msg('verbose', result.msg);
      return res.status(status).send(result);
    }

    if (nbObjects > 20) {
      status = 404;
      result.msg = 'nbObjects not between 1 and 20';
      onelogs.msg('verbose', result.msg);
      return res.status(status).send(result);
    }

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

tile.post(
  '/',
  upload.single('image_filename'),
  asyncMiddleware(async (req, res) => {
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
  }),
);

tile.get(
  '/:id',
  asyncMiddleware(async (req, res) => {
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
    return res.status(status).send(result);
  }),
);

tile.get(
  '/:id/rotate/:angle',
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'tiles.get tile with rotation');
    let status = 500;
    const result = {};
    let buffer = null;

    onelogs.msg('debug', onelogs.fmtRequest(req));

    const { id, angle } = req.params;
    onelogs.msg('debug', `GET id ${id} with rotation ${angle}`);

    // clockwise angle
    const deg = (360 - parseInt(angle)) % 360;

    try {
      const bufferArray = await s3GW.getObject(id);
      if (bufferArray !== null) {
        buffer = Buffer.concat(bufferArray);
      }
      else {
        onelogs.msg('error', 'object not found');
        status = 400;
        result.msg = 'object not found';
        return res.status(status).send(result);
      }
    }
    catch (error) {
      onelogs.msg('error', error);
      status = 500;
      result.msg = 'returning error from server';
      return res.status(status).send(result);
    }

    onelogs.msg('debug', 'image extracted from S3');

    // base image
    let baseBuffer = null;
    // metadata image
    let w = null;
    let h = null;
    try {
      const baseImage = sharp(buffer);
      const md = await baseImage.metadata();
      w = md.width;
      h = md.height;
      baseBuffer = await baseImage
        .extract({
          left: parseInt((w - oneglobals('KINGPIN_CHALL_WIDTH')) / 2),
          top: parseInt((h - oneglobals('KINGPIN_CHALL_HEIGHT')) / 2),
          width: oneglobals('KINGPIN_CHALL_WIDTH'),
          height: oneglobals('KINGPIN_CHALL_HEIGHT'),
        })
        .toBuffer();
    }
    catch (error) {
      onelogs.msg('error', `buffer parsing error: ${error}`);
      status = 500;
      result.msg = 'returning error from server';
      return res.status(status).send(result);
    }

    onelogs.msg('debug', 'buffer charged in base image');

    // rotated image
    let rotatedBuffer = null;
    try {
      const rad = (deg * Math.PI) / 180;
      const cosine = Math.cos(rad);
      const sine = Math.sin(rad);

      // http://stackoverflow.com/questions/3231176/how-to-get-size-of-a-rotated-rectangle
      // Plus 1 border pixel to ensure to show all rotated result for some cases.
      const wr = Math.ceil(Math.abs(w * cosine) + Math.abs(h * sine)) + 1;
      const hr = Math.ceil(Math.abs(w * sine) + Math.abs(h * cosine)) + 1;
      rotatedBuffer = await sharp(buffer)
        .rotate(deg, {
          background: { r: 255, g: 255, b: 255, alpha: 0 },
        })
        .extract({
          left: parseInt((wr - oneglobals('KINGPIN_CHALL_WIDTH')) / 2),
          top: parseInt((hr - oneglobals('KINGPIN_CHALL_HEIGHT')) / 2),
          width: oneglobals('KINGPIN_CHALL_WIDTH'),
          height: oneglobals('KINGPIN_CHALL_HEIGHT'),
        })
        .toBuffer();
    }
    catch (error) {
      onelogs.msg('error', `buffer parsing error: ${error}`);
      status = 500;
      result.msg = 'returning error from server';
      return res.status(status).send(result);
    }

    onelogs.msg('debug', 'instance rotated, cropped');

    try {
      onelogs.msg('debug', 'composing :');
      buffer = await sharp({
        create: {
          width: oneglobals('KINGPIN_CHALL_WIDTH'),
          height: 2 * oneglobals('KINGPIN_CHALL_HEIGHT'),
          channels: 4,
          background: { r: 0, g: 0, b: 0, alpha: 0 },
        },
      })
        .composite([
          { input: baseBuffer, top: 0, left: 0 },
          {
            input: rotatedBuffer,
            top: oneglobals('KINGPIN_CHALL_HEIGHT'),
            left: 0,
          },
        ])
        .png({ palette: true })
        .toBuffer();

      onelogs.msg('debug', 'instances composed in one sprite');

      res.type('image/png');
      status = 200;
      return res.status(status).send(Buffer.from(buffer));
    }
    catch (error) {
      onelogs.msg('error', `error composing image: ${error}`);
      status = 500;
      result.msg = error;
      return res.status(status).send(result);
    }
  }),
);

tile.delete(
  '/:id',
  asyncMiddleware(async (req, res) => {
    onelogs.msg('verbose', 'tiles.delete tile');
    let status;
    let result;

    onelogs.msg('debug', onelogs.fmtRequest(req));

    const { id } = req.params;
    onelogs.msg('debug', `id : ${id}`);

    try {
      const delStatus = await s3GW.deleteObject(id);
      if (delStatus) {
        status = 204;
        result = { tileId: id };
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
  }),
);

export default tile;
