import Jimp from 'jimp';
import onelogs from '../utils/onelogs.js';
import mdb from '../backend/mdb-gw.js';
import s3GW from '../backend/s3-gw.js';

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
  if (rotation > payload.challenge.rotation + 1
    || rotation < payload.challenge.rotation - 1) {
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
  let image = null;
  try {
    image = await Jimp.read(buffer);
  }
  catch (error) {
    onelogs.msg('error', `buffer parsing error: ${error}`);
    return null;
  }

  const len = Math.min(image.bitmap.width, image.bitmap.height);
  const x0 = (image.bitmap.width - len) / 2;
  const y0 = (image.bitmap.height - len) / 2;
  const w = len;
  const h = len;

  if (rotation === 0) {
    try {
      image.crop(x0, y0, w, h);
    }
    catch (error) {
      onelogs.msg('error', `image crop error: ${error}`);
      return null;
    }
  }
  else {
    try {
      image.rotate(rotation);
      const x = image.bitmap.width / 2;
      const y = image.bitmap.height / 2;
      const radius = len / 2;
      image.circle({ radius, x, y });
      const x0prime = (image.bitmap.width - len) / 2;
      const y0prime = (image.bitmap.height - len) / 2;
      image.crop(x0prime, y0prime, w, h);
    }
    catch (error) {
      onelogs.msg('error', `image rotation error: ${error}`);
      return null;
    }
  }

  try {
    buffer = await image.getBufferAsync(Jimp.MIME_PNG);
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
    return mkImage('base', extract, 0);
  }
  if (id === 'rotated') {
    return mkImage('rotated', extract, rotation);
  }

  onelogs.msg('error', `bad index : ${id}`);
  return null;
}

export default { mkChallenge, testChallenge, getResource };
