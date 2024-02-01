import mongoose from 'mongoose';
import util from 'util';
import process from 'process';
import dotenv from 'dotenv';
import onelogs from '../utils/onelogs.js';

dotenv.config();

let LocationsModel = null;
// let ChallengesModel = null;

const uri = `mongodb://${process.env.MDB_DATABASE_SERVER}:${process.env.MDB_DATABASE_PORT}/${process.env.MDB_DATABASE_NAME}`;

const options = {
  auth: {
    username: process.env.MDB_DATABASE_USER,
    password: process.env.MDB_DATABASE_PASSWORD,
  },
  // authSource: process.env.MDB_AUTH_SOURCE,
  useNewUrlParser: true,
};

function getModel(collection) {
  onelogs.msg('debug', 'mdb-gw.getModel');

  if (collection === 'locations') {
    return LocationsModel;
  }

  onelogs.msg('error', `no collection : ${collection}`);
  return null;
}

const start = async () => {
  onelogs.msg('debug', `Mongo URI connexion : ${uri}`);
  onelogs.msg('debug', `Mongo Options connexion : ${util.inspect(options)}`);

  try {
    await mongoose.connect(uri, options);
    onelogs.msg('info', 'Database Connected Successfully!!');
  }
  catch (error) {
    onelogs.msg('error', 'Could not connect to the database');
    onelogs.msg('error', error);

    process.exit(1);
  }

  const locationsSchema = new mongoose.Schema({
    name: String,
    coordinates: {
      x: Number,
      y: Number,
    },
    puzzle: {
      pieces: [String],
      context: String,
    },
    kingpin: {
      extract: String,
    },
  });

  LocationsModel = mongoose.model('locations', locationsSchema);

  /*
  const challengesSchema = new mongoose.Schema({
    token: String, // token de durée courte (5mn)
    ids: [String], // 1..4 => puzzle avec pièces tranformées => 3 contextes dont 1 exact
    hashes: [String], // hash des objets correspondants après transformations
    location: String, // => location choisie au hasard
  });

  ChallengesModel = mongoose.model('challenges', challengesSchema);
  */
};

// List all object paths in bucket
async function findAll(collection, firstObject, nbObjects) {
  onelogs.msg('verbose', 'mdb-gw.findAll');
  onelogs.msg('debug', `${collection} : requesting ${nbObjects} objects after ${firstObject} th`);
  let objs = [];

  /*
  if (typeof firstObject !== 'number' || firstObject < 1) {
    throw new Error('firstObject unavailable');
  }

  if (typeof nbObjects !== 'number' || nbObjects < 1) {
    throw new Error('nbObjects unavailable');
  }
  */

  const skipObjects = firstObject - 1;

  const model = getModel(collection);
  if (model === null) {
    return null;
  }

  try {
    objs = await model.find({}, '-_id', { limit: nbObjects, skip: skipObjects });
  }
  catch (e) {
    onelogs.msg('error', e);
    throw new Error(e);
  }

  return objs;
}

async function getObject(collection, id) {
  onelogs.msg('verbose', 'mdb-gw / getObject');
  onelogs.msg('debug', `id: ${id}`);

  let obj = null;

  const model = getModel(collection);
  if (model === null) {
    return null;
  }

  try {
    obj = await model.findById(id);
  }
  catch (e) {
    onelogs.msg('debug', e);
    obj = null;
  }

  onelogs.msg('debug', `getObject: ${util.inspect(obj)}`);
  return obj;
}

async function findObject(collection, name) {
  onelogs.msg('verbose', 'mdb-gw / findObject');
  onelogs.msg('debug', `name: ${name}`);

  let obj = null;

  const model = getModel(collection);
  if (model === null) {
    return null;
  }

  try {
    obj = await model.findOne({ name }, '-_id');
    onelogs.msg('debug', `findOne result: ${util.inspect(obj)}`);
  }
  catch (e) {
    onelogs.msg('debug', e);
    obj = null;
  }

  onelogs.msg('debug', `findObject: ${util.inspect(obj)}`);
  return obj;
}

// put an object
async function putObject(collection, infos) {
  onelogs.msg('verbose', 'mdb-gw / putObject');
  let result = null;

  const Model = getModel(collection);
  if (Model === null) {
    return result;
  }

  let obj = '';

  try {
    const currentObj = await findObject(collection, infos.name);
    if (currentObj === null) {
      onelogs.msg('debug', 'creating new object');
      const newobj = new Model(infos);
      obj = await newobj.save();
    }
    else {
      onelogs.msg('debug', 'updating object');
      await currentObj.updateOne(infos);
      obj = currentObj;
    }
    result = obj.id;
  }
  catch (e) {
    onelogs.msg('error', e);
    result = null;
  }

  onelogs.msg('debug', util.inspect(obj));
  return result;
}

async function deleteObject(collection, id) {
  onelogs.msg('verbose', 'mdb-gw / deleteObject');
  onelogs.msg('debug', `collection: ${collection}, id: ${id}`);
  let result = false;

  const Model = getModel(collection);
  if (Model === null) {
    return null;
  }

  try {
    const elem = await Model.findOneAndDelete({ name: id });
    onelogs.msg('debug', `deleting object ${id} : ${elem}`);
    if (elem !== null) {
      onelogs.msg('debug', `delete object ok: ${id}`);
      result = true;
    }
    else {
      result = false;
    }
  }
  catch (e) {
    onelogs.msg('error', e);
    result = false;
  }

  return result;
}

async function deleteAllObjects(collection) {
  onelogs.msg('verbose', 'mdb-gw / deleteAllObjects');
  let result = -1;

  const Model = getModel(collection);
  if (Model === null) {
    return result;
  }

  try {
    const nb = await Model.deleteMany({});
    onelogs.msg('debug', `nb objects deleted : ${nb.deletedCount}`);
    result = nb.deletedCount;
  }
  catch (e) {
    onelogs.msg('error', e);
  }

  return result;
}

async function getRandomObjects(collection) {
  onelogs.msg('verbose', 'mdb-gw / getRandomObject');
  let objs = null;

  const model = getModel(collection);
  if (model === null) {
    return null;
  }

  try {
    objs = await model.aggregate([{ $sample: { size: 3 } }]);
  }
  catch (e) {
    onelogs.msg('debug', e);
    objs = null;
  }

  onelogs.msg('debug', `getObject: ${util.inspect(objs)}`);
  return objs;
}

export default {
  start,
  findAll,
  getObject,
  findObject,
  putObject,
  deleteObject,
  deleteAllObjects,
  getRandomObjects,
};
