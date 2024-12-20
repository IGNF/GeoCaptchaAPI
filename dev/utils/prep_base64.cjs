const { Buffer } = require('buffer');
const util = require('util');
const process = require('process');
const validator = require('validator');

if (process.argv.length !== 4) {
  console.error('Expected at least two arguments!');
  process.exit(1);
}

const argField = process.argv[2];
const field = validator.escape(argField);

const argValue = process.argv[3];
if (!validator.isInt(argValue, { min: 0, max: 10000 })) {
  console.error('Expected an integer argument between 0 and 10000!');
  process.exit(1);
}
const value = parseInt(argValue);

const infos = {
  [field]: value,
  h: '',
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
