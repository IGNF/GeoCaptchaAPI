import process from 'process';
import { jwtDecrypt } from 'jose';
import util from 'util';
import onelogs from '../../src/utils/onelogs';

const secret = process.argv[2];
const challengeId = process.argv[3];

const key = Uint8Array.from(secret.substring(0, 64));

const { payload, protectedHeader } = await jwtDecrypt(challengeId, key);

onelogs.msg('info', util.inspect(protectedHeader));
onelogs.msg('info', util.inspect(payload));
