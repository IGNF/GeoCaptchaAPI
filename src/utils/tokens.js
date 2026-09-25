import util from 'util';
import * as jose from 'jose';
import bcrypt from 'bcrypt';

import onelogs from './onelogs.js';
import oneglobals from './oneglobals.js';

const encryptAlgorithm = 'A256CBC-HS512';
let encryptSecret = null;

/**
 * Sets the secret used to encrypt and decrypt tokens.
 *
 * Only the first 64 characters of the provided secret are used and converted into a `Uint8Array`
 * for use by the JOSE encryption and decryption functions.
 *
 * @param {string} s -Secret value used for token encryption and decryption.
 * @returns {void}
 */
function setSecret(s) {
  // Uint8Array.from(string) coerce chaque caractère via ToNumber (lettres => 0) : on encode en UTF-8 à la place
  encryptSecret = new TextEncoder().encode(s.substring(0, 64));
}

/**
 * Validate whether a payload has the expected token payload type.
 *
 * A valid payload must contain a `type` property whose value is exactly `challenge`.
 * @param {object} payload - Payload object to validate.
 * @returns {boolean} `true` when the payload type is `challenge`, otherwise `false`.
 */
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

/**
 * Generates an encrypted JWT token from a challenge payload.
 *
 * The payload must pass `isPayload()` validation and the expiration delay must be expressed as a
 * number followed by `d`, `h`, or `m`, such as `1d`, `2h` or `30m`.
 *
 * The token is encrypted using the configured secret and the `A256CBC-HS512` encryption algorithm.
 *
 * @async
 * @param {object} payload - Payload to encrypt into the token.
 * @param {string} delay - Token expiration delay, expressed in days, hours or minutes.
 * @returns {Promise<string|null>} The encrypted token,  or `null` when the payload or delay is
 * invalid or token generation fails.
 */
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

/**
 * Decrypts and validate an encrypted JWT token.
 *
 * The token is decrypted using the configured encryption secret. The resulting payload is then
 * validated using `isPayload()` before being returned.
 *
 * @async
 * @param {string} token - Encrypted JWT token to decrypt and validate.
 * @returns {Promise<object|null>} The decrypted payload when valid, or `null` when the token
 * cannot be decrypted.
 */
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

/**
 * Generates a bcrypt hash for a key.
 *
 * The bcrypt salt-round count is obtained from the global `PASSWORD_SALT` configuration value.
 *
 * @async
 * @param {string} key - Key to hash
 * @returns {Promise<string>} The bcrypt hash of the provided key.
 */
async function generateHash(key) {
  const saltRounds = oneglobals.get('PASSWORD_SALT');
  return await bcrypt.hash(key, Number(saltRounds));
}

/**
 * Generates a new cryptographic key and its corresponding hash.
 *
 * Creates a random HS512 secret, export it as a JWK, extracts the encoded key, and generates a
 * bcrypt hash of that key.
 *
 * @async
 * @returns {Promise<{key: string, hashedKey: string}>} The generated key and its bcrypt hash.
 */
async function generateKeyAndHash() {
  const secret = await jose.generateSecret('HS512', { extractable: true });
  const jwk = await jose.exportJWK(secret);
  const key = jwk.k;
  const hashedKey = await generateHash(key);
  return { key, hashedKey };
}

/**
 * Verifies an API key against a bcrypt hash.
 *
 * @async
 * @param {string} apiKey - API key to verify.
 * @param {string} hashedKey - Bcrypt hash against the API key is compared.
 * @returns {Promise<boolean>} `true` when the API key matches the hash, otherwise `false`.
 */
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
