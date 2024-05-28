const { Buffer } = require('buffer');
const util = require('util');
const process = require('process');

if (process.argv.length !== 3) {
  console.error('Expected at least one argument!');
  process.exit(1);
}

const arg = process.argv[2];
const value = parseInt(arg);

if (!Number.isInteger(value) || value < 0 || value > 359) {
  console.error('Expected an integer argument between 0 and 359!');
  process.exit(1);
}

const infos = {
  angle: value,
};

const stringJson = JSON.stringify(infos);
const stringBuffer = Buffer.from(stringJson);
const stringBase64 = stringBuffer.toString('base64');

console.log(stringBase64);
// will output: "Y29sYnloZW1vbmQ6dGVzdDEyMyFAIw=="

const base64Buffer = Buffer.from(stringBase64, 'base64');
const stringBase64Decoded = base64Buffer.toString();
const infosDecoded = JSON.parse(stringBase64Decoded);

console.log(util.inspect(infosDecoded));
