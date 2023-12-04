import util from 'node:util';
import { randomBytes } from 'node:crypto';

console.log('calcul d\'un secret de 64 octets :');

const secret = randomBytes(64).toString('hex');
console.log(secret);
