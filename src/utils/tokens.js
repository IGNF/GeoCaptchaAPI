import process from 'process';
import dotenv from 'dotenv';
import util from 'util';
import jwt from 'jsonwebtoken';
import onelogs from './onelogs.js';

// Set up Global configuration access
dotenv.config();

function isPayload(payload) {
  onelogs.msg('debug', 'tokens / isPayload');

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
function generateToken(payload, delay) {
  onelogs.msg('debug', 'tokens / generateToken');

  const jwtSecretKey = process.env.JWT_SECRET_KEY;

  if (!isPayload(payload)) {
    onelogs.msg('error', `generateToken : payload unvailable => ${util.inspect(payload)}`);
    return null;
  }

  const regex = /^\d+[d|h|m]$/;
  if (!regex.test(delay)) {
    onelogs.msg('error', `generateToken : delay unvailable => ${delay}`);
    return null;
  }

  return jwt.sign(payload, jwtSecretKey, { algorithm: 'HS512', expiresIn: delay });
}

// Verification of JWT
function readToken(token) {
  onelogs.msg('debug', 'tokens / readToken');
  onelogs.msg('debug', token);

  let payload = null;
  const jwtSecretKey = process.env.JWT_SECRET_KEY;

  try {
    const pl = jwt.verify(token, jwtSecretKey);
    onelogs.msg('debug', `payload readable: ${util.inspect(pl)}`);
    if (!isPayload(pl)) {
      onelogs.msg('error', 'payload not well formated');
      payload = null;
    }
    else {
      onelogs.msg('debug', 'payload available');
      payload = pl;
    }
  }
  catch (error) {
    onelogs.msg('error', `no payload available : ${error}`);
    payload = null;
  }

  return payload;
}

export default { readToken, generateToken };
