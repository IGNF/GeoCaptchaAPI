import * as Minio from 'minio';
import util from 'util';
import { Buffer } from 'buffer';

import onelogs from '../utils/onelogs.js';
import oneglobals from '../utils/oneglobals.js';

let s3Client = null;

async function init() {
  let bUseSSL = true;
  if (oneglobals.get('S3_USESSL') === 'false') {
    bUseSSL = false;
  }

  const s3Config = {
    endPoint: oneglobals.get('S3_ENDPOINT'),
    port: parseInt(oneglobals.get('S3_PORT'), 10),
    useSSL: bUseSSL,
    accessKey: oneglobals.get('S3_TILES_KEY_ID'),
    secretKey: oneglobals.get('S3_TILES_KEY_SECRET'),
    region: oneglobals.get('S3_REGION'),
  };

  onelogs.msg('info', { msg: `${s3Config.endPoint}:${s3Config.port} / ${s3Config.accessKey}`, secretKey: 'tete' });
  onelogs.msg('info', { msg: 'S3 conf', ...s3Config });

  s3Client = await new Minio.Client(s3Config);

  onelogs.msg('debug', { msg: `s3 client initialized with ${util.inspect(s3Config)}` });

  // TODO : retour en fonction de l'état S3
  return true;
}

// List all object paths in bucket
async function findAll(firstObject, nbObjects) {
  onelogs.msg('info', { function: 's3-gw.findAll' });
  onelogs.msg('info', { msg: `requesting ${nbObjects} objects from  the ${firstObject} th` });
  const objs = [];
  let count = 1;
  let readObjects = 0;
  let passed = 0;

  if (firstObject < 1) {
    onelogs.msg('error', { msg: `firstObject must be greater or equal than 1, got ${firstObject}` });
    return null;
  }

  try {
    const listing = await s3Client.listObjectsV2(oneglobals.get('S3_TILES_BUCKET'));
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

  onelogs.msg('debug', { msg: `${nbObjects} readed from ${firstObject} th` });
  onelogs.msg('debug', { msg: `passed: ${passed}` });
  return objs;
}

// List all object paths in bucket
async function findAllNoRestriction() {
  onelogs.msg('info', { function: 's3-gw.findAllNoRestriction' });
  onelogs.msg('info', { msg: `requesting objects` });
  const objs = [];

  try {
    const listing = await s3Client.listObjectsV2(oneglobals.get('S3_TILES_BUCKET'));
    await listing.every(async (obj) => {
      objs.push(obj);
      return true;
    });
  }
  catch (err) {
    onelogs.msg('error', err);
  }

  return objs;
}

async function getObject(id) {
  onelogs.msg('info', { function: 's3-gw / getObject' });
  const data = [];

  let objectSize = 0;
  try {
    const stream = await s3Client.getObject(oneglobals.get('S3_TILES_BUCKET'), id);
    if (stream === null) {
      onelogs.msg('error', { msg: 'stream from s3 is null' });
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
    onelogs.msg('error', { msg: 'data streamed is nulled or 0 sized' });
    return null;
  }
  return Buffer.concat(data);
}

async function objectExists(id) {
  onelogs.msg('info', { function: 's3-gw / objectExists' });

  try {
    const stats = await s3Client.statObject(oneglobals.get('S3_TILES_BUCKET'), id);
    onelogs.msg('debug', { msg: `Object ${id} / stats: ${util.inspect(stats)}` });
    return stats;
  }
  catch (err) {
    if (err.code !== 'NotFound') {
      onelogs.msg('error', err);
      return null;
    }
  }
}

async function putObject(id, buffer) {
  onelogs.msg('info', { function: 's3-gw / putObject' });
  let objInfo = null;

  try {
    objInfo = await s3Client.putObject(oneglobals.get('S3_TILES_BUCKET'), id, buffer);
  }
  catch (e) {
    onelogs.msg('error', e);
    objInfo = null;
  }

  return objInfo;
}

async function deleteObject(id) {
  onelogs.msg('info', { function: 's3-gw / deleteObject' });

  try {
    await s3Client.removeObject(oneglobals.get('S3_TILES_BUCKET'), id);
    // removeObject not returning anything, but throwing if error
    onelogs.msg('debug', { msg: `remove object ok : ${id}` });
  }
  catch (e) {
    onelogs.msg('error', e);
    return false;
  }

  return true;
}

async function isBucket(bucketName) {
  onelogs.msg('info', { function: 's3-gw / isBucket' });
  let b = null;

  try {
    b = await s3Client.bucketExists(bucketName);
    onelogs.msg('debug', { msg: `bucket ${bucketName} exists : ${b}` });
    if (b === undefined) {
      b = false;
    }
  }
  catch (e) {
    onelogs.msg('error', 'an error has occured when requesting minio', e);
    onelogs.msg('error', e);
    return null;
  }

  return b;
}

export default {
  init,
  findAll,
  findAllNoRestriction,
  getObject,
  putObject,
  deleteObject,
  isBucket,
  objectExists,
};
