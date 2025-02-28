import { subtle } from 'crypto';
import * as jose from 'jose';
import util from 'util';

import onelogs from '../../src/utils/onelogs.js';

const key = await subtle.generateKey(
  {
    name: 'HMAC',
    hash: 'SHA-256',
    length: 512,
  },
  true,
  ['sign', 'verify'],
);

const secret = await subtle.exportKey('jwk', key);
onelogs.msg('debug', `SHA-256 512 bits => ${secret.k}`);

const key2 = await subtle.generateKey(
  {
    name: 'AES-CBC',
    length: 256,
  },
  true,
  ['encrypt', 'decrypt'],
);

const secret2 = await subtle.exportKey('jwk', key2);
onelogs.msg('debug', `AES-CBC 256bits => ${secret2.k}`);

const secret3 = await jose.generateSecret('HS512');
const jwk3 = await jose.exportJWK(secret3);
onelogs.msg('debug', `Jose / HS512 => ${util.inspect(jwk3)}`);
