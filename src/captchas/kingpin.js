import sharp from 'sharp';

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
      onelogs.msg('error', 'No kingpin available');
      return null;
    }

    // choix de l'image
    const { backendId, frontendId } = objs[0];
    const { backendId, frontendId } = objs[0];
    // choix de la rotation
    const angle = 20 + Math.round(Math.random() * 320);
    const angle = 20 + Math.round(Math.random() * 320);

    challenge = {
      backendId,
      frontendId,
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
    onelogs.msg('error', 'kingpin placement error');
    return false;
  }

  return true;
}

async function getResource(challenge) {
  onelogs.msg('verbose', 'kingpin / getResource');

  const { frontendId, backendId, angle } = challenge;
  onelogs.msg(
    'debug',
    `type: kingpin, images: [${frontendId}, ${backendId}], angle: ${angle}`,
  );

  // clockwise angle
  const deg = (360 - parseInt(angle)) % 360;

  let backendBuffer = null;
  let frontendBuffer = null;

  const { frontendId, backendId, angle } = challenge;
  onelogs.msg(
    'debug',
    `type: kingpin, images: [${frontendId}, ${backendId}], angle: ${angle}`,
  );

  // clockwise angle
  const deg = (360 - parseInt(angle)) % 360;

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
  catch (err) {
    onelogs.msg('error', `retrieving images error: ${err}`);
    return null;
  }

  onelogs.msg('debug', 'images extracted from S3');
  onelogs.msg('debug', 'images extracted from S3');

  // metadata image
  try {
    const baseImage = sharp(backendBuffer);
    const md = await baseImage.metadata();
    const w = md.width;
    const h = md.height;
    let baseBuffer = await baseImage
      .extract({
        left: parseInt((w - oneglobals('KINGPIN_CHALL_WIDTH')) / 2),
        top: parseInt((h - oneglobals('KINGPIN_CHALL_HEIGHT')) / 2),
        width: oneglobals('KINGPIN_CHALL_WIDTH'),
        height: oneglobals('KINGPIN_CHALL_HEIGHT'),
      })
      .toBuffer();

    let baseCircledBuffer = await sharp('./src/captchas/resources/circle.png')
      .composite([{input:baseBuffer,blend:'in'}]).toBuffer()
    
    onelogs.msg('debug', 'Background buffer is ready ');

    // rotated image
    let rotatedBuffer = null;

    const rad = (deg * Math.PI) / 180;
    const cosine = Math.cos(rad);
    const sine = Math.sin(rad);

    // http://stackoverflow.com/questions/3231176/how-to-get-size-of-a-rotated-rectangle
    // Plus 1 border pixel to ensure to show all rotated result for some cases.
    const wr = Math.ceil(Math.abs(w * cosine) + Math.abs(h * sine)) + 1;
    const hr = Math.ceil(Math.abs(w * sine) + Math.abs(h * cosine)) + 1;
    rotatedBuffer = await sharp(frontendBuffer)
      .rotate(deg, {
        background: { r: 255, g: 255, b: 255, alpha: 0 },
      })
      .extract({
        left: parseInt((wr - oneglobals('KINGPIN_CHALL_WIDTH')) / 2),
        top: parseInt((hr - oneglobals('KINGPIN_CHALL_HEIGHT')) / 2),
        width: oneglobals('KINGPIN_CHALL_WIDTH'),
        height: oneglobals('KINGPIN_CHALL_HEIGHT'),
      })
      .composite([
        { input: './src/captchas/resources/circle.png', top: 0, left: 0 },
      ])
      .toBuffer();

    onelogs.msg('debug', 'Foreground buffer is ready');
      
    // Final composition
    let buffer = await sharp(baseCircledBuffer)
    .composite([{input:rotatedBuffer,blend:'lighten'}])
    .png({ palette: true })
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
    const tileCol = tileCoord[0];
    const tileRow = tileCoord[1];

    // TODO : FAIRE du WMS ! plutôt que 18 requêtes HTTP WMTS + la composition de l'image globale ! 
    
    const tile1Promise = wmts.tile(
      backendLayer,
      tileMatrix,
      tileCol - 1,
      tileRow - 1,
    );
    const tile2Promise = wmts.tile(
      backendLayer,
      tileMatrix,
      tileCol,
      tileRow - 1,
    );
    const tile3Promise = wmts.tile(
      backendLayer,
      tileMatrix,
      tileCol + 1,
      tileRow - 1,
    );
    const tile4Promise = wmts.tile(
      backendLayer,
      tileMatrix,
      tileCol - 1,
      tileRow,
    );
    const tile5Promise = wmts.tile(backendLayer, tileMatrix, tileCol, tileRow);
    const tile6Promise = wmts.tile(
      backendLayer,
      tileMatrix,
      tileCol + 1,
      tileRow,
    );
    const tile7Promise = wmts.tile(
      backendLayer,
      tileMatrix,
      tileCol - 1,
      tileRow + 1,
    );
    const tile8Promise = wmts.tile(
      backendLayer,
      tileMatrix,
      tileCol,
      tileRow + 1,
    );
    const tile9Promise = wmts.tile(
      backendLayer,
      tileMatrix,
      tileCol + 1,
      tileRow + 1,
    );

    const tile11Promise = wmts.tile(
      frontendLayer,
      tileMatrix,
      tileCol - 1,
      tileRow - 1,
    );
    const tile12Promise = wmts.tile(
      frontendLayer,
      tileMatrix,
      tileCol,
      tileRow - 1,
    );
    const tile13Promise = wmts.tile(
      frontendLayer,
      tileMatrix,
      tileCol + 1,
      tileRow - 1,
    );
    const tile14Promise = wmts.tile(
      frontendLayer,
      tileMatrix,
      tileCol - 1,
      tileRow,
    );
    const tile15Promise = wmts.tile(
      frontendLayer,
      tileMatrix,
      tileCol,
      tileRow,
    );
    const tile16Promise = wmts.tile(
      frontendLayer,
      tileMatrix,
      tileCol + 1,
      tileRow,
    );
    const tile17Promise = wmts.tile(
      frontendLayer,
      tileMatrix,
      tileCol - 1,
      tileRow + 1,
    );
    const tile18Promise = wmts.tile(
      frontendLayer,
      tileMatrix,
      tileCol,
      tileRow + 1,
    );
    const tile19Promise = wmts.tile(
      frontendLayer,
      tileMatrix,
      backendLayer,
      tileMatrix,
      tileCol - 1,
      tileRow,
    );
    const tile5Promise = wmts.tile(backendLayer, tileMatrix, tileCol, tileRow);
    const tile6Promise = wmts.tile(
      backendLayer,
      tileMatrix,
      tileCol + 1,
      tileRow,
    );
    const tile7Promise = wmts.tile(
      backendLayer,
      tileMatrix,
      tileCol - 1,
      tileRow + 1,
    );
    const tile8Promise = wmts.tile(
      backendLayer,
      tileMatrix,
      tileCol,
      tileRow + 1,
    );
    const tile9Promise = wmts.tile(
      backendLayer,
      tileMatrix,
      tileCol + 1,
      tileRow + 1,
    );

    const tile11Promise = wmts.tile(
      frontendLayer,
      tileMatrix,
      tileCol - 1,
      tileRow - 1,
    );
    const tile12Promise = wmts.tile(
      frontendLayer,
      tileMatrix,
      tileCol,
      tileRow - 1,
    );
    const tile13Promise = wmts.tile(
      frontendLayer,
      tileMatrix,
      tileCol + 1,
      tileRow - 1,
    );
    const tile14Promise = wmts.tile(
      frontendLayer,
      tileMatrix,
      tileCol - 1,
      tileRow,
    );
    const tile15Promise = wmts.tile(
      frontendLayer,
      tileMatrix,
      tileCol,
      tileRow,
    );
    const tile16Promise = wmts.tile(
      frontendLayer,
      tileMatrix,
      tileCol + 1,
      tileRow,
    );
    const tile17Promise = wmts.tile(
      frontendLayer,
      tileMatrix,
      tileCol - 1,
      tileRow + 1,
    );
    const tile18Promise = wmts.tile(
      frontendLayer,
      tileMatrix,
      tileCol,
      tileRow + 1,
    );
    const tile19Promise = wmts.tile(
      frontendLayer,
      tileMatrix,
      tileCol + 1,
      tileRow + 1,
    );


    const asyncs = await Promise.allSettled([
      tile1Promise,
      tile2Promise,
      tile3Promise,
      tile4Promise,
      tile5Promise,
      tile6Promise,
      tile7Promise,
      tile8Promise,
      tile9Promise,
      tile11Promise,
      tile12Promise,
      tile13Promise,
      tile14Promise,
      tile15Promise,
      tile16Promise,
      tile17Promise,
      tile18Promise,
      tile19Promise,
      tile5Promise,
      tile6Promise,
      tile7Promise,
      tile8Promise,
      tile9Promise,
      tile11Promise,
      tile12Promise,
      tile13Promise,
      tile14Promise,
      tile15Promise,
      tile16Promise,
      tile17Promise,
      tile18Promise,
      tile19Promise,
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

    if (tiles.length !== 18) {
    if (tiles.length !== 18) {
      onelogs.msg('error', 'WMTS error : tile missing...');
      onelogs.msg('error', `type kingpin / Coordinates: ${tileCoord}`);
      return null;
    }
  }
  catch (err) {
    onelogs.msg('error', `type kingpin / Coordinates: ${tileCoord}`);
    onelogs.msg('error', `WMTS error: ${err}`);
    return null;
  }

  try {
    const x0 =
      (3 * oneglobals('TILE_PIXEL_SIZE') - oneglobals('KINGPIN_WIDTH')) / 2;
    const y0 =
      (3 * oneglobals('TILE_PIXEL_SIZE') - oneglobals('KINGPIN_HEIGHT')) / 2;

    const backendBuffer = await sharp({
      create: {
        width: 3 * oneglobals('TILE_PIXEL_SIZE'),
        height: 3 * oneglobals('TILE_PIXEL_SIZE'),
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      },
    })
      .composite([
        { input: tiles[0], left: 0, top: 0 },
        { input: tiles[1], left: oneglobals('TILE_PIXEL_SIZE'), top: 0 },
        { input: tiles[2], left: 2 * oneglobals('TILE_PIXEL_SIZE'), top: 0 },
        { input: tiles[3], left: 0, top: oneglobals('TILE_PIXEL_SIZE') },
        {
          input: tiles[4],
          left: oneglobals('TILE_PIXEL_SIZE'),
          top: oneglobals('TILE_PIXEL_SIZE'),
        },
        {
          input: tiles[5],
          left: 2 * oneglobals('TILE_PIXEL_SIZE'),
          top: oneglobals('TILE_PIXEL_SIZE'),
        },
        { input: tiles[6], left: 0, top: 2 * oneglobals('TILE_PIXEL_SIZE') },
        {
          input: tiles[7],
          left: oneglobals('TILE_PIXEL_SIZE'),
          top: 2 * oneglobals('TILE_PIXEL_SIZE'),
        },
        {
          input: tiles[8],
          left: 2 * oneglobals('TILE_PIXEL_SIZE'),
          top: 2 * oneglobals('TILE_PIXEL_SIZE'),
        },
      ])
      .extract({
        left: parseInt(x0),
        top: parseInt(y0),
        width: oneglobals('KINGPIN_WIDTH'),
        height: oneglobals('KINGPIN_HEIGHT'),
      })
      .png({ palette: true })
      .toBuffer();

    const frontendBuffer = await sharp({
      create: {
        width: 3 * oneglobals('TILE_PIXEL_SIZE'),
        height: 3 * oneglobals('TILE_PIXEL_SIZE'),
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      },
    })
      .composite([
        { input: tiles[9], left: 0, top: 0 },
        { input: tiles[10], left: oneglobals('TILE_PIXEL_SIZE'), top: 0 },
        { input: tiles[11], left: 2 * oneglobals('TILE_PIXEL_SIZE'), top: 0 },
        { input: tiles[12], left: 0, top: oneglobals('TILE_PIXEL_SIZE') },
        {
          input: tiles[13],
          left: oneglobals('TILE_PIXEL_SIZE'),
          top: oneglobals('TILE_PIXEL_SIZE'),
        },
        {
          input: tiles[14],
          left: 2 * oneglobals('TILE_PIXEL_SIZE'),
          top: oneglobals('TILE_PIXEL_SIZE'),
        },
        { input: tiles[15], left: 0, top: 2 * oneglobals('TILE_PIXEL_SIZE') },
        {
          input: tiles[16],
          left: oneglobals('TILE_PIXEL_SIZE'),
          top: 2 * oneglobals('TILE_PIXEL_SIZE'),
        },
        {
          input: tiles[17],
          left: 2 * oneglobals('TILE_PIXEL_SIZE'),
          top: 2 * oneglobals('TILE_PIXEL_SIZE'),
        },
      ])
      .extract({
        left: parseInt(x0),
        top: parseInt(y0),
        width: oneglobals('KINGPIN_WIDTH'),
        height: oneglobals('KINGPIN_HEIGHT'),
      })
      .png({ palette: true })
      .toBuffer();

    return [backendBuffer, frontendBuffer];
    return [backendBuffer, frontendBuffer];
  }
  catch (err) {
    onelogs.msg('error', `type kingpin / Coordinates: ${tileCoord}`);
    onelogs.msg('error', `Composition image error: ${err}`);
    return null;
  }
}

export default { mkChallenge, testChallenge, getResource, mkBaseImage };
