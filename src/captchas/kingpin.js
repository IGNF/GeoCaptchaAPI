import Jimp from 'jimp';
import onelogs from '../utils/onelogs.js';
import mdb from '../backend/mdb-gw.js';
import s3GW from '../backend/s3-gw.js';
import Buffer from 'node:buffer';

const KINGPIN_CHALL_WIDTH = 300;
const KINGPIN_CHALL_HEIGHT = 200;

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

function testChallenge(payload, infos) {
  onelogs.msg('verbose', 'kingpin / testChallenge');
  let { angle } = infos;

  onelogs.msg('debug', `angle = ${angle}`);

  angle %= 360;
  const ecart = Math.abs(angle - payload.challenge.angle);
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

async function getResource(payload, id) {
  onelogs.msg('verbose', 'kingpin / getResource');

  const { extract, angle } = payload.challenge;

  if (id === 'base') {
    return mkImage('base', extract, angle);
  }

  onelogs.msg('error', `bad index : ${id}`);
  return null;
}

export default { mkChallenge, testChallenge, getResource };
