import express from 'express';
import util from 'util';
import { Buffer } from 'buffer';
import multer from 'multer';
import jimp from 'jimp';
import imagemin from 'imagemin';
import imageminPngquant from 'imagemin-pngquant';

import s3GW from '../backend/s3-gw.js';
import onelogs from '../utils/onelogs.js';
import asyncMiddleware from '../utils/async-wrapper.js';
//import onerotate from '../utils/onerotate.js';

const KINGPIN_CHALL_WIDTH = 300;
const KINGPIN_CHALL_HEIGHT = 200;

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
        // res.attachment(`${id}.png`);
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
    onelogs.msg('verbose', 'tiles.get tile');
    let status = 500;
    const result = {};
    let buffer = null;

    onelogs.msg('debug', onelogs.fmtRequest(req));

    const { id, angle } = req.params;
    onelogs.msg('debug', `GET id ${id} with rotation ${angle}`);

    try {
      const bufferArray = await s3GW.getObject(id);
      if (bufferArray !== null) {
        buffer = Buffer.concat(bufferArray);
      }
      else {
        result.msg = 'unknown error';
        status = 500;
        return res.status(status).send(result);
      }
    }
    catch (error) {
      result.msg = error;
      status = 500;
      return res.status(status).send(result);
    }

    let image = null;
    try {
      onelogs.msg('debug', 'loading image in Jimp');
      image = await jimp.read(buffer);
      onelogs.msg(
        'debug',
        `Jimp Image read: [${image.getWidth()}, ${image.getHeight()}]`,
      );
    }
    catch (error) {
      onelogs.msg('error', `buffer parsing error: ${error}`);
      return null;
    }

    const x0 = (image.getWidth() - KINGPIN_CHALL_WIDTH) / 2;
    const y0 = (image.getHeight() - KINGPIN_CHALL_HEIGHT) / 2;
    image.crop(x0, y0, KINGPIN_CHALL_WIDTH, KINGPIN_CHALL_HEIGHT);
    onelogs.msg('debug', 'Jimp instance cropped');

    image.scale(2, jimp.RESIZE_BICUBIC);
    onelogs.msg('debug', 'Jimp instance scaled *2');

    image.rotate(parseInt(angle));
    onelogs.msg('debug', 'Jimp instance rotated');

    image.scale(0.5, jimp.RESIZE_BICUBIC);
    onelogs.msg('debug', 'Jimp instance scaled *0.5');

    //image.color([{ apply: 'hue', params: [20] }]);
    //onelogs.msg('debug', 'Jimp instance hued');

    //image.rotate(parseInt(angle));
    //onerotate.advancedRotate(image, angle);

    try {
      const bufferTemp = await image.getBufferAsync(jimp.MIME_PNG);
      buffer = await imagemin.buffer(bufferTemp, {
        plugins: [
          imageminPngquant({
            quality: [0.6, 0.8],
            speed: 10,
          }),
        ],
      });
      onelogs.msg('debug', 'Jimp instance minified');
    }
    catch (error) {
      onelogs.msg('error', `error writing image to buffer: ${error}`);
      return null;
    }

    res.type('image/png');
    status = 200;
    return res.status(status).send(Buffer.from(buffer));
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
