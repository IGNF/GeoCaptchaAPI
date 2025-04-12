import util from 'util';
import * as jose from 'jose';
import onelogs from './onelogs.js';
import oneglobals from './oneglobals.js';

const encryptAlgorithm = 'A256CBC-HS512';
const encryptSecret = Uint8Array.from(
  oneglobals.get('JWT_SECRET_KEY').substring(0, 64),
);

function isPayload(payload) {
  onelogs.msg('verbose', 'tokens / isPayload');

  // JSON ?
  try {
    // JSON.parse(payload);
    if (payload.type !== 'challenge') {
      return false;
    }
  }
  catch (error) {
    onelogs.msg('verbose', `no payload : ${error}`);
    return false;
  }

  return true;
}

// Generating JWT
async function generateToken(payload, delay) {
  onelogs.msg('verbose', 'tokens / generateToken');

  if (!isPayload(payload)) {
    onelogs.msg(
      'error',
      `generateToken : payload unvailable => ${util.inspect(payload)}`,
    );
    return null;
  }

  const regex = /^\d+[d|h|m]$/;
  if (!regex.test(delay)) {
    onelogs.msg('error', `generateToken : delay unvailable => ${delay}`);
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
  onelogs.msg('verbose', 'tokens / readToken');
  onelogs.msg('debug', token);

  try {
    const { payload, protectedHeader } = await jose.jwtDecrypt(
      token,
      encryptSecret,
    );
    onelogs.msg('debug', `header: ${util.inspect(protectedHeader)}`);
    onelogs.msg('debug', `payload: ${util.inspect(payload)}`);

    if (isPayload(payload)) {
      onelogs.msg('debug', 'payload available');
      return payload;
    }

    onelogs.msg('error', 'payload not well formated');
    return null;
  }
  catch (e) {
    onelogs.msg('error', e);
  }

  return null;
}

async function generateKey() {
  const secret = await jose.generateSecret('HS512', { extractable: true });
  const jwk = await jose.exportJWK(secret);
  return jwk.k;
}

export default { readToken, generateToken, generateKey };
