import onelogs from '../utils/onelogs.js';
import mdb from '../backend/mdb-gw.js';
import s3GW from '../backend/s3-gw.js';
import diverse from '../utils/diverse.js';
import { Buffer } from 'node:buffer';

async function mkChallenge() {
  onelogs.msg('verbose', 'puzzle / mkChallenge');
  let challenge = null;

  try {
    const objs = await mdb.getRandomObjects('locations', 3);
    if (!Array.isArray(objs) || objs.length !== 3) {
      return null;
    }

    const location = objs[0];

    // random sur les contextes
    // context random order
    const tc = diverse.shuffle([0, 1, 2]);
    let ctx = 'b1';
    if (tc[1] === 0) {
      ctx = 'b2';
    }
    else if (tc[2] === 0) {
      ctx = 'b3';
    }

    const context = {
      b1: { url: objs[tc[0]].puzzle.context },
      b2: { url: objs[tc[1]].puzzle.context },
      b3: { url: objs[tc[2]].puzzle.context },
      ctx,
    };

    // rotations aléatoires des pièces du puzzle
    // tiles random order
    const to = diverse.shuffle([1, 2, 3, 4]);
    // tiles rotation
    const tr = [4, 4, 4, 4].map((x) => Math.floor(Math.random() * x));

    const puzzle = {
      p1: {
        tile: to[0],
        rotation: tr[0],
        url: diverse.tilePath(location, to[0], tr[0]),
      },
      p2: {
        tile: to[1],
        rotation: tr[1],
        url: diverse.tilePath(location, to[1], tr[1]),
      },
      p3: {
        tile: to[2],
        rotation: tr[2],
        url: diverse.tilePath(location, to[2], tr[2]),
      },
      p4: {
        tile: to[3],
        rotation: tr[3],
        url: diverse.tilePath(location, to[3], tr[3]),
      },
    };

    challenge = {
      puzzle,
      context,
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
  onelogs.msg('verbose', 'puzzle / testChallenge');

  if (!infos.puzzle || !infos.ctx) {
    const result = 'unavailable argument(s) in params';
    onelogs.msg('debug', result);
    return false;
  }

  const { puzzle, ctx } = infos;

  onelogs.msg('debug', `ctx clicked = ${ctx}`);
  onelogs.inspect('debug', puzzle);

  if (
    puzzle.p1.position !== challenge.puzzle.p1.tile ||
    puzzle.p2.position !== challenge.puzzle.p2.tile ||
    puzzle.p3.position !== challenge.puzzle.p3.tile ||
    puzzle.p4.position !== challenge.puzzle.p4.tile
  ) {
    onelogs.msg('error', 'puzzle placement error');
    return false;
  }

  if (
    (puzzle.p1.rotation + challenge.puzzle.p1.rotation) % 4 !== 0 ||
    (puzzle.p2.rotation + challenge.puzzle.p2.rotation) % 4 !== 0 ||
    (puzzle.p3.rotation + challenge.puzzle.p3.rotation) % 4 !== 0 ||
    (puzzle.p4.rotation + challenge.puzzle.p4.rotation) % 4 !== 0
  ) {
    onelogs.msg('error', 'puzzle rotation error');
    return false;
  }

  if (ctx !== challenge.context.ctx) {
    onelogs.msg('error', 'bad localization');
    return false;
  }

  return true;
}

async function getResource(challenge) {
  onelogs.msg('verbose', 'puzzle / getResource');
  const id = 'p1';
  onelogs.msg('error', 'puzzle / getResource NOT AVAILABLE');

  let tile = null;

  switch (id) {
    case 'p1':
      tile = challenge.puzzle.p1.url;
      break;
    case 'p2':
      tile = challenge.puzzle.p2.url;
      break;
    case 'p3':
      tile = challenge.puzzle.p3.url;
      break;
    case 'p4':
      tile = challenge.puzzle.p4.url;
      break;
    case 'b1':
      tile = challenge.context.b1.url;
      break;
    case 'b2':
      tile = challenge.context.b2.url;
      break;
    case 'b3':
      tile = challenge.context.b3.url;
      break;
    default:
      onelogs.msg('error', `unknown index : ${id}`);
  }

  onelogs.msg('debug', `url tile: ${tile}`);

  // image buffer
  let buffer = null;

  if (tile) {
    try {
      const bufferArray = await s3GW.getObject(tile);
      if (bufferArray !== null) {
        buffer = Buffer.concat(bufferArray);
      }
    }
    catch (error) {
      onelogs.msg('error', error);
    }
  }
  else {
    onelogs.msg('error', 'bad image id');
  }

  return buffer;
}

export default { mkChallenge, testChallenge, getResource };
