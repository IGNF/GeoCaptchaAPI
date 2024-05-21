const { Buffer } = require('buffer');
const util = require('util');

const infos = {
  angle: 108,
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
