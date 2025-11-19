import util from 'util';
import * as jose from 'jose';
import bcrypt from 'bcrypt';

import onelogs from './onelogs.js';
import oneglobals from './oneglobals.js';

const encryptAlgorithm = 'A256CBC-HS512';
let encryptSecret = null;

function setSecret(s) {
  encryptSecret = Uint8Array.from(s.substring(0, 64));
}

function isPayload(payload) {
  onelogs.msg('info', { function: 'tokens / isPayload' });

  // JSON ?
  try {
    // JSON.parse(payload);
    if (payload.type !== 'challenge') {
      return false;
    }
  }
  catch (error) {
    onelogs.msg('info', { msg: `no payload : ${error}` });
    return false;
  }

  return true;
}

// Generating JWT
async function generateToken(payload, delay) {
  onelogs.msg('info', { function: 'tokens / generateToken' });

  if (!isPayload(payload)) {
    onelogs.msg('error', { msg: `generateToken : payload unvailable => ${util.inspect(payload)}` });
    return null;
  }

  const regex = /^\d+[d|h|m]$/;
  if (!regex.test(delay)) {
    onelogs.msg('error', { msg: `generateToken : delay unvailable => ${delay}` });
    return null;
  }

  try {
    const token = await new jose.EncryptJWT(payload)
      .setProtectedHeader({ alg: 'dir', enc: encryptAlgorithm })
      .setExpirationTime(delay)
      .encrypt(encryptSecret);

    return token;
  }
  catch (e) {
    onelogs.msg('error', e);
  }

  return null;
}

// Verification of JWT
async function readToken(token) {
  onelogs.msg('info', { function: 'tokens / readToken' });
  onelogs.msg('debug', token);

  try {
    const { payload, protectedHeader } = await jose.jwtDecrypt(token, encryptSecret);
    onelogs.msg('debug', { msg: `header: ${util.inspect(protectedHeader)}` });
    onelogs.msg('debug', { msg: `payload: ${util.inspect(payload)}` });

    if (isPayload(payload)) {
      onelogs.msg('debug', { msg: 'payload available' });
      return payload;
    }

    onelogs.msg('error', { msg: 'payload not well formated' });
    return null;
  }
  catch (e) {
    onelogs.msg('error', e);
  }

  return null;
}

async function generateHash(key) {
  const saltRounds = oneglobals.get('PASSWORD_SALT');
  return await bcrypt.hash(key, Number(saltRounds));
}

async function generateKeyAndHash() {
  const secret = await jose.generateSecret('HS512', { extractable: true });
  const jwk = await jose.exportJWK(secret);
  const key = jwk.k;
  const hashedKey = await generateHash(key);
  return { key, hashedKey };
}

async function verifyKey(apiKey, hashedKey) {
  onelogs.msg('debug', { msg: 'Verifying key', apiKey, hashedKey });
  return await bcrypt.compare(apiKey, hashedKey);
}

export default {
  setSecret,
  readToken,
  generateToken,
  generateHash,
  generateKeyAndHash,
  verifyKey,
};
