import sharp from 'sharp';
import util from 'util';

import oneglobals from '../utils/oneglobals.js';
import wmts from '../geopf/wmts.js';
import onelogs from '../utils/onelogs.js';
import mdb from '../backend/mdb-gw.js';
import s3GW from '../backend/s3-gw.js';

async function mkChallenge() {
  onelogs.msg('verbose', 'kingpin / mkChallenge');
  let challenge = null;

  try {
    const objs = await mdb.getRandomObjects(
      oneglobals('COLLECTION_KINGPINS'),
      1,
    );
    if (!Array.isArray(objs) || objs.length !== 1) {
      onelogs.msg('error', 'No kingpin available');
      return null;
    }

    // choix de l'image
    const { name, backendId, frontendId } = objs[0];
    // choix de la rotation
    const angle = 20 + Math.round(Math.random() * 320);

    challenge = {
      name,
      backendId,
      frontendId,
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
    onelogs.msg('error', 'kingpin placement error');
    onelogs.msg('info', `stat: kingpin,${challenge.name},echec,${ecart}`);
    return false;
  }
  else {
    onelogs.msg('info', `stat: kingpin,${challenge.name},reussite,${ecart}`);
  }

  return true;
}

async function getResource(challenge) {
  onelogs.msg('verbose', 'kingpin / getResource');

  const { frontendId, backendId, angle } = challenge;

  // clockwise angle
  const deg = (360 - parseInt(angle)) % 360;

  onelogs.msg(
    'debug',
    `type: kingpin, images: [${frontendId}, ${backendId}], angle (clockwise): ${deg}`,
  );

  let backendBuffer = null;
  let frontendBuffer = null;

  try {
    const backendPromise = s3GW.getObject(backendId);
    const frontendPromise = s3GW.getObject(frontendId);

    const asyncs = await Promise.allSettled([backendPromise, frontendPromise]);
    onelogs.msg('debug', 'Promise.allSettled passed');

    {
      const backendResult = asyncs[0];
      if (backendResult.status === 'fulfilled') {
        backendBuffer = backendResult.value;
      }
      else {
        onelogs.msg('error', `no backend : ${backendResult.reason}`);
        return null;
      }
    }
    {
      const frontendResult = asyncs[1];
      if (frontendResult.status === 'fulfilled') {
        frontendBuffer = frontendResult.value;
      }
      else {
        onelogs.msg('error', `no frontend : ${frontendResult.reason}`);
        return null;
      }
    }
  }
  catch (err) {
    onelogs.msg('error', `retrieving images error: ${err}`);
    return null;
  }

  onelogs.msg('debug', 'images extracted from S3');

  // metadata image
  try {
    const chall_width = parseInt(oneglobals('KINGPIN_CHALL_WIDTH'));
    const chall_height = parseInt(oneglobals('KINGPIN_CHALL_HEIGHT'));

    const baseImage = sharp(backendBuffer);
    const md = await baseImage.metadata();
    const w = md.width;
    const h = md.height;
    const left = parseInt((w - chall_width) / 2);
    const top = parseInt((h - chall_height) / 2);
    const width = chall_width;
    const height = chall_height;

    baseImage.extract({ left, top, width, height }).composite([
      {
        input: './src/captchas/resources/circle.png',
        blend: 'dest-in',
      },
    ]);

    onelogs.msg(
      'debug',
      `Background buffer is extracted: [${left},${top},${width},${height}]`,
    );

    // rotated image
    let rotatedBuffer = null;

    /*const rad = (deg * Math.PI) / 180;
    const cosine = Math.cos(rad);
    const sine = Math.sin(rad);

    // http://stackoverflow.com/questions/3231176/how-to-get-size-of-a-rotated-rectangle
    // Plus 1 border pixel to ensure to show all rotated result for some cases.
    const wr = Math.ceil(Math.abs(w * cosine) + Math.abs(h * sine));
    const hr = Math.ceil(Math.abs(w * sine) + Math.abs(h * cosine));*/

    rotatedBuffer = await sharp(frontendBuffer)
      .rotate(deg, {
        background: {
          r: 255,
          g: 255,
          b: 255,
          alpha: 0,
        },
      })
      .toBuffer();

    const frontImage = sharp(rotatedBuffer);
    const mr = await frontImage.metadata();
    const wr = mr.width;
    const hr = mr.height;

    const frontBuffer = await frontImage
      .extract({
        left: parseInt((wr - chall_width) / 2),
        top: parseInt((hr - chall_height) / 2),
        width: chall_width,
        height: chall_height,
      })
      .composite([
        {
          input: './src/captchas/resources/circle.png',
          blend: 'dest-out',
        },
      ])
      .toBuffer();

    onelogs.msg('debug', 'Foreground buffer is ready');

    // composing sprite
    const buffer = await baseImage
      .composite([
        {
          input: frontBuffer,
          blend: 'atop',
        },
      ])
      .png({ palette: true, quality: 60 })
      .toBuffer();

    onelogs.msg('debug', 'Background and Foreground are merged ');

    return buffer;
  }
  catch (error) {
    onelogs.msg('error', `buffer parsing error: ${error}`);
    return null;
  }
}

async function mkBaseImage(tileCoord, tileMatrix, mode) {
  onelogs.msg('verbose', 'kingpin / mkBaseImage');

  if (!Array.isArray(tileCoord) || tileCoord.length !== 2) {
    onelogs.msg('error', 'captcha generation error');
    onelogs.msg('error', `type kingpin / Coordinates: ${tileCoord}`);
    return null;
  }

  let backendLayer = null;
  let frontendLayer = null;
  switch (mode) {
    case 'plan-sur-plan':
      backendLayer = oneglobals('LAYER_PLAN');
      frontendLayer = oneglobals('LAYER_PLAN');
      break;
    case 'plan|scan':
    case 'scan':
      backendLayer = oneglobals('LAYER_PLAN');
      frontendLayer = oneglobals('LAYER_SCAN');
      break;
    case 'plan|ortho':
    case 'ortho':
      backendLayer = oneglobals('LAYER_PLAN');
      frontendLayer = oneglobals('LAYER_ORTHO');
      break;
    default:
      onelogs.msg(
        'error',
        `error parsing mode : ${mode} not in ['scan', 'ortho','plan|scan','plan|ortho']`,
      );
      return null;
  }

  const tiles = [];
  try {
    const tileCol = Number(tileCoord[0]);
    const tileRow = Number(tileCoord[1]);

    onelogs.msg('debug', `extract tiles at [col ${tileCol}, row ${tileRow}]`);

    const tileBackLeftPromise = wmts.tile(
      backendLayer,
      tileMatrix,
      tileCol - 1,
      tileRow,
    );
    const tileBackCenterPromise = wmts.tile(
      backendLayer,
      tileMatrix,
      tileCol,
      tileRow,
    );
    const tileBackRightPromise = wmts.tile(
      backendLayer,
      tileMatrix,
      tileCol + 1,
      tileRow,
    );
    const tileFrontPromise = wmts.tile(
      frontendLayer,
      tileMatrix,
      tileCol,
      tileRow,
    );

    const asyncs = await Promise.allSettled([
      tileBackLeftPromise,
      tileBackCenterPromise,
      tileBackRightPromise,
      tileFrontPromise,
    ]);
    onelogs.msg('debug', 'WMTS step passed');

    asyncs.forEach((tileResult) => {
      if (tileResult.status === 'fulfilled') {
        if (tileResult.value === null) {
          onelogs.msg('error', 'WMTS tile missing...');
          return null;
        }
        tiles.push(tileResult.value);
      }
      else {
        onelogs.msg('error', tileResult.reason);
        return null;
      }
    });

    if (tiles.length != 4) {
      onelogs.msg('error', 'WMTS error...');
      onelogs.msg('error', `type kingpin / Coordinates: ${tileCoord}`);
      return null;
    }
  }
  catch (err) {
    onelogs.msg('error', `type kingpin / Coordinates: ${tileCoord}`);
    onelogs.msg('error', `WMTS error: ${err}`);
    return null;
  }

  onelogs.msg('debug', '4 image tiles available');

  try {
    const x0 = Math.floor(
      (3 * oneglobals('TILE_PIXEL_SIZE') - oneglobals('KINGPIN_WIDTH')) / 2,
    );
    const y0 = Math.floor(
      (3 * oneglobals('TILE_PIXEL_SIZE') - oneglobals('KINGPIN_HEIGHT')) / 2,
    );

    onelogs.msg('debug', 'pixelsize ' + oneglobals('TILE_PIXEL_SIZE'));
    onelogs.msg(
      'debug',
      'kingpinwidth ' +
        oneglobals('KINGPIN_WIDTH') +
        ' / ' +
        oneglobals('KINGPIN_HEIGHT'),
    );
    onelogs.msg('debug', `x0 ${x0} | y0 ${y0}`);

    let tempBackendBuffer = await sharp({
      create: {
        width: 3 * oneglobals('TILE_PIXEL_SIZE'),
        height: 3 * oneglobals('TILE_PIXEL_SIZE'),
        channels: 4,
        background: {
          r: 0,
          g: 0,
          b: 0,
          alpha: 100,
        },
      },
    })
      .composite([
        {
          input: tiles[0],
          left: 0,
          top: oneglobals('TILE_PIXEL_SIZE'),
        },
        {
          input: tiles[1],
          left: oneglobals('TILE_PIXEL_SIZE'),
          top: oneglobals('TILE_PIXEL_SIZE'),
        },
        {
          input: tiles[2],
          left: 2 * oneglobals('TILE_PIXEL_SIZE'),
          top: oneglobals('TILE_PIXEL_SIZE'),
        },
      ])
      .png()
      .toBuffer();

    onelogs.msg('debug', 'backend composed');

    // Use of temporary buffer to avoid Sharp pipeline behavior (composite at the end)
    let backendBuffer = await sharp(tempBackendBuffer)
      .extract({
        left: x0,
        top: y0,
        width: oneglobals('KINGPIN_WIDTH'),
        height: oneglobals('KINGPIN_HEIGHT'),
      })
      .png({ palette: true })
      .toBuffer();

    onelogs.msg('debug', 'backend cropped');

    const tempFrontendBuffer = await sharp({
      create: {
        width: 3 * oneglobals('TILE_PIXEL_SIZE'),
        height: 3 * oneglobals('TILE_PIXEL_SIZE'),
        channels: 4,
        background: {
          r: 0,
          g: 0,
          b: 0,
          alpha: 100,
        },
      },
    })
      .composite([
        {
          input: tiles[3],
          left: oneglobals('TILE_PIXEL_SIZE'),
          top: oneglobals('TILE_PIXEL_SIZE'),
        },
      ])
      .png()
      .toBuffer();

    onelogs.msg('debug', 'frontend composed');

    const frontendBuffer = await sharp(tempFrontendBuffer)
      .extract({
        left: x0,
        top: y0,
        width: oneglobals('KINGPIN_WIDTH'),
        height: oneglobals('KINGPIN_HEIGHT'),
      })
      .png({ palette: true })
      .toBuffer();

    onelogs.msg('debug', 'frontend cropped');

    return [backendBuffer, frontendBuffer];
  }
  catch (err) {
    onelogs.msg('error', `type kingpin / Coordinates: ${tileCoord}`);
    onelogs.msg('error', `Composition image error: ${err}`);
    return null;
  }
}

async function addCaptcha(infos) {
  onelogs.msg('verbose', 'kingpin / addCaptcha');

  if (
    infos.name === undefined ||
    infos.tileCoord.x === undefined ||
    infos.tileCoord.y === undefined ||
    infos.tileMatrix === undefined ||
    infos.mode === undefined
  ) {
    onelogs.msg('error', 'addCaptcha called with unavailable parameters');
    return false;
  }

  const name = infos.name;
  const x = parseInt(infos.tileCoord.x);
  const y = parseInt(infos.tileCoord.y);
  const tileMatrix = parseInt(infos.tileMatrix);
  const mode = infos.mode;

  let backendImage = null;
  let frontendImage = null;
  try {
    const images = await mkBaseImage([x, y], tileMatrix, mode);

    if (Array.isArray(images) && images.length == 2) {
      [backendImage, frontendImage] = images;
    }
    else {
      onelogs.msg('error', 'empty image buffers from mkBaseImage');
      return false;
    }
  }
  catch (err) {
    onelogs.msg('error', err);
    return false;
  }

  onelogs.msg('debug', 'mkBaseImage succedeed');

  infos.backendId = `${name}-backend.png`;
  infos.frontendId = `${name}-frontend.png`;

  // store kingpin images
  try {
    await s3GW.putObject(infos.backendId, backendImage);
    await s3GW.putObject(infos.frontendId, frontendImage);
  }
  catch (err) {
    onelogs.msg('error', err);
    return null;
  }

  // store kingpin kingpin
  try {
    const doc = await mdb.putObject(oneglobals('COLLECTION_KINGPINS'), infos);
    if (doc === null) {
      return null;
    }
  }
  catch (err) {
    onelogs.msg('error', err);
    return null;
  }

  onelogs.msg('debug', `kingpin.addCaptcha document: ${util.inspect(infos)}`);
  return true;
}

export default {
  mkChallenge,
  testChallenge,
  getResource,
  mkBaseImage,
  addCaptcha,
};
