import mongoose from 'mongoose';
import util from 'util';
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
    x: Number,
    y: Number,
    ids: [String],
    hashes: [String],
    context: String,
    hashContext: String,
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
  onelogs.msg('verbose', `${collection} : requesting ${nbObjects} objects after ${firstObject} th`);
  let objs = [];
  const skipObjects = firstObject - 1;

  const model = getModel(collection);
  if (model === null) {
    return null;
  }

  try {
    objs = await model.find({}, null, { limit: nbObjects, skip: skipObjects });
  }
  catch (e) {
    onelogs.msg('error', e);
    objs = null;
  }

  return objs;
}

async function getObject(collection, id) {
  onelogs.msg('verbose', 'mdb-gw / getObject');
  let obj = null;

  const model = getModel(collection);
  if (model === null) {
    return null;
  }

  try {
    obj = await model.findOne({ name: id });
  }
  catch (e) {
    onelogs.msg('debug', e);
    obj = null;
  }

  onelogs.msg('debug', `getObject: ${util.inspect(obj)}`);
  return obj;
}

// put an object
async function putObject(collection, infos) {
  onelogs.msg('verbose', 'mdb-gw / putObject');
  let result = false;

  const Model = getModel(collection);
  if (Model === null) {
    return null;
  }

  let obj = '';

  try {
    const currentObj = await getObject(collection, infos.name);
    if (currentObj === null) {
      onelogs.msg('debug', 'creating new object');
      const newobj = new Model(infos);
      obj = await newobj.save();
      result = true;
    }
    else {
      onelogs.msg('debug', 'updating object');
      await currentObj.updateOne(infos);
      result = true;
      obj = currentObj;
    }
  }
  catch (e) {
    onelogs.msg('error', e);
    result = false;
  }

  onelogs.msg('debug', util.inspect(obj));
  return result;
}

async function deleteObject(collection, id) {
  onelogs.msg('verbose', 'mdb-gw / deleteObject');
  let result = false;

  const Model = getModel(collection);
  if (Model === null) {
    return null;
  }

  try {
    await Model.findOneAndDelete({ name: id });
    onelogs.msg('debug', `delete object ok: ${id}`);
    result = true;
  }
  catch (e) {
    onelogs.msg('error', e);
    result = false;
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
  putObject,
  deleteObject,
  getRandomObjects,
};
