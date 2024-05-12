import Jimp from 'jimp';
import { Buffer } from 'node:buffer';

import geocoding from '../geopf/geocoding.js';
import Coordinates from '../geopf/coordinates.js';
import wmts from '../geopf/wmts.js';
import onelogs from '../utils/onelogs.js';
import mdb from '../backend/mdb-gw.js';
import s3GW from '../backend/s3-gw.js';

const KINGPIN_CHALL_WIDTH = 300;
const KINGPIN_CHALL_HEIGHT = 200;

const LAYER = 'GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2';
const TILE_MATRIX = 17;
const TILE_PIXEL_SIZE = 256;
const KINGPIN_WIDTH = 361; // (256 * sqrt(2))
const KINGPIN_HEIGHT = 361; // (256 * sqrt(2))

async function mkChallenge() {
  onelogs.msg('verbose', 'kingpin / mkChallenge');
  let challenge = null;

  try {
    const objs = await mdb.getRandomObjects('locations');
    if (objs === null) {
      return null;
    }

    // choix de l'image
    const { extract } = objs[0].kingpin;
    // choix de la rotation
    const angle = Math.round(Math.random() * 360);

    challenge = {
      extract,
      angle,
    };
  }
  catch (err) {
    onelogs.msg('error', err);
    return null;
  }

  onelogs.msg('debug', challenge);
  return challenge;
}

function testChallenge(challenge, infos) {
  onelogs.msg('verbose', 'kingpin / testChallenge');
  let { angle } = infos;

  onelogs.msg('debug', `angle = ${angle}`);

  angle %= 360;
  const ecart = Math.abs(angle - challenge.angle);
  if (ecart > 2) {
    onelogs.msg('error', 'puzzle placement error');
    return false;
  }

  return true;
}

async function mkImage(type, id, angle) {
  onelogs.msg('verbose', 'kingpin / mkImage');
  onelogs.msg('debug', `type: ${type}, id: ${id}, angle: ${angle}`);

  if (type !== 'base') {
    onelogs.msg('error', 'unknwown image type selected...');
    return null;
  }

  angle = Math.round(angle % 360);

  let buffer = null;
  try {
    const bufferArray = await s3GW.getObject(id);
    if (bufferArray !== null) {
      buffer = Buffer.concat(bufferArray);
    }
  }
  catch (error) {
    onelogs.msg('error', error);
    return null;
  }

  // base image
  let extractedImage = null;
  try {
    extractedImage = await Jimp.read(buffer);
    onelogs.msg(
      'debug',
      `Jimp Image read: [${extractedImage.getWidth()}, ${extractedImage.getHeight()}]`,
    );
  }
  catch (error) {
    onelogs.msg('error', `buffer parsing error: ${error}`);
    return null;
  }

  const baseImage = extractedImage.clone();
  const x0 = (baseImage.getWidth() - KINGPIN_CHALL_WIDTH) / 2;
  const y0 = (baseImage.getHeight() - KINGPIN_CHALL_HEIGHT) / 2;
  baseImage.crop(x0, y0, KINGPIN_CHALL_WIDTH, KINGPIN_CHALL_HEIGHT);

  const rotatedImage = extractedImage.clone();
  rotatedImage.rotate(angle);
  const xr0 = (rotatedImage.getWidth() - KINGPIN_CHALL_WIDTH) / 2;
  const yr0 = (rotatedImage.getHeight() - KINGPIN_CHALL_HEIGHT) / 2;
  rotatedImage.crop(xr0, yr0, KINGPIN_CHALL_WIDTH, KINGPIN_CHALL_HEIGHT);
  rotatedImage.color([{ apply: 'hue', params: [20] }]);

  const challengeImage = new Jimp(
    KINGPIN_CHALL_WIDTH,
    2 * KINGPIN_CHALL_HEIGHT,
    0x00000000,
  );
  challengeImage.composite(baseImage, 0, 0);
  challengeImage.composite(rotatedImage, 0, KINGPIN_CHALL_HEIGHT);

  try {
    buffer = await challengeImage.getBufferAsync(Jimp.MIME_PNG);
  }
  catch (error) {
    onelogs.msg('error', `error writing image to buffer: ${error}`);
    return null;
  }

  return buffer;
}

async function getResource(challenge, id) {
  onelogs.msg('verbose', 'kingpin / getResource');

  const { extract, angle } = challenge;

  if (id === 'base') {
    return mkImage('base', extract, angle);
  }

  onelogs.msg('error', `unknown resource : ${id}`);
  return null;
}

async function mkBaseImage(name) {
  onelogs.msg('verbose', 'kingpin / mkBaseImage');

  let tileCoord = null;
  try {
    const coord = await geocoding.search(name);
    if (coord instanceof Coordinates) {
      tileCoord = wmts.getCR(TILE_MATRIX, coord);
      if (!Array.isArray(tileCoord) || tileCoord.length !== 2) {
        onelogs.msg('error', 'Geocoding error');
        onelogs.msg('debug', `name: ${name} / Coordinates: ${tileCoord}`);
        return null;
      }
    }
    else {
      return null;
    }
  }
  catch (err) {
    onelogs.msg('error', `name: ${name} / Coordinates: ${tileCoord}`);
    onelogs.msg('error', `Geocoding error: ${err}`);
    return null;
  }

  const tiles = [];
  try {
    const tileCol = tileCoord[0];
    const tileRow = tileCoord[1];
    const tile1Promise = wmts.tile(LAYER, TILE_MATRIX, tileCol, tileRow);
    const tile2Promise = wmts.tile(LAYER, TILE_MATRIX, tileCol + 1, tileRow);
    const tile3Promise = wmts.tile(LAYER, TILE_MATRIX, tileCol, tileRow + 1);
    const tile4Promise = wmts.tile(
      LAYER,
      TILE_MATRIX,
      tileCol + 1,
      tileRow + 1,
    );
    const asyncs = await Promise.allSettled([
      tile1Promise,
      tile2Promise,
      tile3Promise,
      tile4Promise,
    ]);
    onelogs.msg('debug', 'WMTS passed');

    asyncs.forEach((tileResult) => {
      if (tileResult.status === 'fulfilled') {
        tiles.push(tileResult.value);
      }
      else {
        onelogs.msg('error', tileResult.reason);
      }
    });

    if (tiles.length !== 4) {
      onelogs.msg('error', 'WMTS error : tile missing...');
      onelogs.msg('error', `name: ${name} / Coordinates: ${tileCoord}`);
      return null;
    }
  }
  catch (err) {
    onelogs.msg('error', `name: ${name} / Coordinates: ${tileCoord}`);
    onelogs.msg('error', `WMTS error: ${err}`);
    return null;
  }

  try {
    const baseImage = new Jimp(
      2 * TILE_PIXEL_SIZE,
      2 * TILE_PIXEL_SIZE,
      0x00000000,
    );

    const tile1Img = await Jimp.read(tiles[0]);
    baseImage.composite(tile1Img, 0, 0);
    const tile2Img = await Jimp.read(tiles[1]);
    baseImage.composite(tile2Img, TILE_PIXEL_SIZE, 0);
    const tile3Img = await Jimp.read(tiles[2]);
    baseImage.composite(tile3Img, 0, TILE_PIXEL_SIZE);
    const tile4Img = await Jimp.read(tiles[3]);
    baseImage.composite(tile4Img, TILE_PIXEL_SIZE, TILE_PIXEL_SIZE);

    const x0 = (baseImage.getWidth() - KINGPIN_WIDTH) / 2;
    const y0 = (baseImage.getHeight() - KINGPIN_HEIGHT) / 2;
    baseImage.crop(x0, y0, KINGPIN_WIDTH, KINGPIN_HEIGHT);

    return await baseImage.getBufferAsync(Jimp.MIME_PNG);
  }
  catch (err) {
    onelogs.msg('error', `name: ${name} / Coordinates: ${tileCoord}`);
    onelogs.msg('error', `Composition image error: ${err}`);
    return null;
  }
}

export default { mkChallenge, testChallenge, getResource, mkBaseImage };
