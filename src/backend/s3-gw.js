'use strict';

const Minio = require('minio');
require('dotenv').config();
const util = require('util');

const onelogs = require('../utils/onelogs');


let bUseSSL = true;
if ( process.env.MINIO_TILES_USESSL == 'false' ){
  bUseSSL = false;
}

const s3Config = {
  endPoint: process.env.MINIO_TILES_ENDPOINT,
  port: parseInt(process.env.MINIO_TILES_PORT),
  useSSL: bUseSSL,
  accessKey: process.env.MINIO_TILES_USER,
  secretKey: process.env.MINIO_TILES_PASSWORD
};


const s3Client = new Minio.Client(s3Config);


// List all object paths in bucket 
async function findAll(firstObject, nbObjects) { 
  onelogs.msg("verbose", "s3-gw.findAll");
  onelogs.msg("verbose", "requesting " + nbObjects + " objects after " + firstObject + "th");
  onelogs.msg("debug", "s3: " + s3Config.endPoint + ":" + s3Config.port + " (" + s3Config.accessKey + ")");
  const objs = [];
  let count=0;
  let readObjects = 0;

  try {
    const objectsStream = await s3Client.listObjectsV2(process.env.MINIO_TILES_BUCKET);
    
    for await ( const obj of objectsStream ) {
      if ( count < firstObject ) {
        count++;
      }
      else if ( readObjects < nbObjects ) {
        objs.push(obj);
        readObjects++;
      }
      else {
        break;
      }
    }
  }
  catch (e) {
    onelogs.msg("error", e);
    objs=null;
  }
  
  onelogs.msg("debug", nbObjects + " readed from " + firstObject + "th");
  return objs;
}


async function getObject(id) {
  onelogs.msg("verbose", "s3-gw / getObject");
  let data = [];
  try {
    const dataStream = await s3Client.getObject(process.env.MINIO_TILES_BUCKET, id);

    for await (const chunk of dataStream) {
      data.push(chunk);
    }
  }
  catch (e) {
    console.log(e);
    return null;
  }
  
  return data;
}


async function putObject(id, buffer) {
  onelogs.msg("verbose", "s3-gw / putObject");
  let objInfo = null;

  try { 
    objInfo = await s3Client.putObject(process.env.MINIO_TILES_BUCKET, id, buffer);
  }
  catch (e) {
    onelogs.msg("error", e);
    objInfo = null;
  }

  return objInfo;
}


async function deleteObject(id) {
  onelogs.msg("verbose", "s3-gw / deleteObject");

  try {
    await s3Client.removeObject(process.env.MINIO_TILES_BUCKET,id);
    onelogs.msg("debug", "remove object ok: " + id );
  }
  catch(e) {
    onelogs.msg("error", e);
    return false;
  }

  return true;
}

module.exports = { findAll, getObject, putObject, deleteObject }
