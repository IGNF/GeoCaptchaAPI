import Jimp from 'jimp';
import onelogs from '../utils/onelogs.js';
import mdb from '../backend/mdb-gw.js';
import s3GW from '../backend/s3-gw.js';

const KINGPIN_CHALL_WIDTH = 300;
const KINGPIN_CHALL_HEIGHT = 200;

async function mkChallenge() {
  onelogs.msg('verbose', 'mkChallenge');
  let chall = null;

  try {
    const objs = await mdb.getRandomObjects('locations');
    if (objs === null) {
      return null;
    }

    // choix de l'image
    const { extract } = objs[0].kingpin;
    // choix de la rotation
    const rotation = Math.round(Math.random() * 360);

    chall = {
      extract,
      rotation,
    };
  }
  catch (err) {
    onelogs.msg('error', err);
    return null;
  }

  onelogs.msg('debug', chall);
  return chall;
}

async function testChallenge(payload, infos) {
  onelogs.msg('verbose', 'kingpin / testChallenge');
  let { rotation } = infos;

  onelogs.msg('debug', `rotation = ${rotation}`);

  rotation %= 360;
  const ecart = Math.abs(rotation - payload.challenge.rotation);
  if (ecart > 2) {
    onelogs.msg('error', 'puzzle placement error');
    return false;
  }

  return true;
}

async function mkImage(type, id, rotation) {
  onelogs.msg('verbose', 'kingpin / mkImage');
  onelogs.msg('debug', `type: ${type}, id: {id}, rotation: ${rotation}`);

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
  let baseImage = null;
  try {
    baseImage = await Jimp.read(buffer);
  }
  catch (error) {
    onelogs.msg('error', `buffer parsing error: ${error}`);
    return null;
  }

  const rotatedImage = baseImage.clone();

  const challengeImage = new Jimp(KINGPIN_CHALL_WIDTH, 2 * KINGPIN_CHALL_HEIGHT, 0x00000000);
  const x0 = (baseImage.getWidth() - KINGPIN_CHALL_WIDTH) / 2;
  const y0 = (baseImage.getHeight() - KINGPIN_CHALL_HEIGHT) / 2;
  challengeImage.composite(baseImage, 0, 0);

  rotatedImage.rotate(rotation);
  const x0prime = (rotatedImage.getWidth() - KINGPIN_CHALL_WIDTH) / 2;
  const y0prime = (rotatedImage.getHeight() - KINGPIN_CHALL_HEIGHT) / 2;
  rotatedImage.crop(x0prime, y0prime, KINGPIN_CHALL_WIDTH, KINGPIN_CHALL_HEIGHT);
  rotatedImage.color([{ apply: 'hue', params: [-90] }]);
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

  const { extract, rotation } = payload.challenge;

  if (id === 'base') {
    return mkImage('base', extract, rotation);
  }

  onelogs.msg('error', `bad index : ${id}`);
  return null;
}

export default { mkChallenge, testChallenge, getResource };
