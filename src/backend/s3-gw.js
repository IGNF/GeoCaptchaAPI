import * as Minio from 'minio';
import process from 'process';
import dotenv from 'dotenv';
import onelogs from '../utils/onelogs.js';

dotenv.config();

let bUseSSL = true;
if (process.env.S3_USESSL === 'false') {
  bUseSSL = false;
}

const s3Config = {
  endPoint: process.env.S3_ENDPOINT,
  port: parseInt(process.env.S3_PORT, 10),
  useSSL: bUseSSL,
  accessKey: process.env.S3_TILES_KEY_ID,
  secretKey: process.env.S3_TILES_KEY_SECRET,
  region: process.env.S3_REGION,
};

const s3Client = new Minio.Client(s3Config);

// List all object paths in bucket
async function findAll(firstObject, nbObjects) {
  onelogs.msg('verbose', 's3-gw.findAll');
  onelogs.msg(
    'verbose',
    `requesting ${nbObjects} objects after ${firstObject} th`,
  );
  const objs = [];
  let count = 0;
  let readObjects = 0;
  let passed = 0;

  try {
    const listing = await s3Client.listObjectsV2(process.env.S3_TILES_BUCKET);
    await listing.every(async (obj) => {
      passed += 1;
      if (count < firstObject) {
        count += 1;
        return true;
      }
      if (readObjects < nbObjects) {
        objs.push(obj);
        readObjects += 1;
        return true;
      }
      return false;
    });
  }
  catch (err) {
    onelogs.msg('error', err);
  }

  onelogs.msg('debug', `${nbObjects} readed from ${firstObject} th`);
  onelogs.msg('debug', `passed: ${passed}`);
  return objs;
}

async function getObject(id) {
  onelogs.msg('verbose', 's3-gw / getObject');
  const data = [];

  let objectSize = 0;
  try {
    const stream = await s3Client.getObject(process.env.S3_TILES_BUCKET, id);
    if (stream === null) {
      onelogs.msg('error', 'stream from s3 is null');
      return null;
    }
    await stream.forEach(async (chunk) => {
      data.push(chunk);
      objectSize += chunk.length;
    });
  }
  catch (err) {
    onelogs.msg('error', err);
    return null;
  }

  if (data === null || objectSize === 0) {
    onelogs.msg('error', 'data streamed is nulled or 0 sized');
    return null;
  }
  return data;
}

async function putObject(id, buffer) {
  onelogs.msg('verbose', 's3-gw / putObject');
  let objInfo = null;

  try {
    objInfo = await s3Client.putObject(process.env.S3_TILES_BUCKET, id, buffer);
  }
  catch (e) {
    onelogs.msg('error', e);
    objInfo = null;
  }

  return objInfo;
}

async function deleteObject(id) {
  onelogs.msg('verbose', 's3-gw / deleteObject');

  try {
    await s3Client.removeObject(process.env.S3_TILES_BUCKET, id);
    // removeObject not returning anything, but throwing if error
    onelogs.msg('debug', `remove object ok : ${id}`);
  }
  catch (e) {
    onelogs.msg('error', e);
    return false;
  }

  return true;
}

async function isBucket(bucketName) {
  onelogs.msg('verbose', 's3-gw / isBucket');
  let b = null;

  try {
    b = await s3Client.bucketExists(bucketName);
    onelogs.msg('debug', `bucket ${bucketName} exists : ${b}`);
  }
  catch (e) {
    onelogs.msg('error', e);
    return null;
  }

  return b;
}

export default {
  findAll,
  getObject,
  putObject,
  deleteObject,
  isBucket,
};
