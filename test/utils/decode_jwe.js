import console from 'node:console';
import process from 'process';
import { jwtDecrypt } from 'jose';
import util from 'util';

const secret = process.argv[2];
const challengeId = process.argv[3];

const key = Uint8Array.from(secret.substring(0, 64))

const { payload, protectedHeader } = await jwtDecrypt(challengeId, key);

console.log(util.inspect(protectedHeader));
onelogs.msg(util.inspect(payload));