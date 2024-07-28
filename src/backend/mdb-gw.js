import mongoose, { Schema } from 'mongoose';
import util from 'util';
import process from 'process';
import dotenv from 'dotenv';
import onelogs from '../utils/onelogs.js';

dotenv.config();

// MongoDB instance available
let BInit = false;
// Locations Model
let LocationsModel = null;
// Quiz Model
let QuizModel = null;
// Sessions Model
let SessionsModel = null;
// cUsers Model
let CUsersModel = null;
// kingpins Model
let KingpinsModel = null;
// MongoDB connexion
let uriMongo = null;
let optionsMongo = null;

if (process.env.MDB_CLUSTER_CONNECTION === 'false') {
  uriMongo = `mongodb://${process.env.MDB_DATABASE_SERVER}:${process.env.MDB_DATABASE_PORT}/${process.env.MDB_DATABASE_NAME}`;
  optionsMongo = {
    auth: {
      username: process.env.MDB_DATABASE_USER,
      password: process.env.MDB_DATABASE_PASSWORD,
    },
  };
}
else {
  uriMongo = `mongodb+srv://${process.env.MDB_DATABASE_SERVER}/${process.env.MDB_DATABASE_NAME}`;
  optionsMongo = {
    auth: {
      username: process.env.MDB_DATABASE_USER,
      password: process.env.MDB_DATABASE_PASSWORD,
    },
    authSource: 'admin',
  };
}

async function getModel(collection) {
  onelogs.msg('verbose', 'mdb-gw / getModel');

  if (BInit === false) {
    onelogs.msg('info', 'connecting to db...');
    BInit = await start();
    if (BInit === true) {
      onelogs.msg('info', 'db available');
    }
    else {
      onelogs.msg('error', 'db unavailable');
    }
  }

  if (collection === 'locations') {
    if (LocationsModel === null) {
      onelogs.msg('error', 'init db error / LocationsModel is null');
    }
    return LocationsModel;
  }

  if (collection === 'kingpins') {
    if (KingpinsModel === null) {
      onelogs.msg('error', 'init db error / KingpinsModel is null');
    }
    return KingpinsModel;
  }

  if (collection === 'quiz') {
    if (QuizModel === null) {
      onelogs.msg('error', 'init db error / QuizModel is null');
    }
    return QuizModel;  
  }

  if (collection === 'sessions') {
    if (SessionsModel === null) {
      onelogs.msg('error', 'init db error / SessionsModel is null');
    }
    return SessionsModel;
  }

  if (collection === 'cusers') {
    if (CUsersModel === null) {
      onelogs.msg('error', 'init db error / CUsersModel is null');
    }
    return CUsersModel;
  }

  onelogs.msg('error', `no collection : ${collection}`);
  return null;
}

async function start() {
  onelogs.msg('debug', `Mongo URI connection : ${uriMongo}`);
  onelogs.msg(
    'debug',
    `Mongo Options connection : ${util.inspect(optionsMongo)}`,
  );

  try {
    await mongoose.connect(uriMongo, optionsMongo);
    onelogs.msg('info', 'Database Connected Successfully!!');
  }
  catch (error) {
    onelogs.msg('error', 'Could not connect to the database');
    onelogs.msg('error', error);
    return false;
  }

  {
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
  }

  {
    const kingpinsSchema = new mongoose.Schema(
      {
        name: String,
        tileCoord: {
          x: Number,
          y: Number,
        },
        tileMatrix: Number,
        mode: {
          type: { $type: String, enum: ['scan', 'ortho'] },
        },
        backendId: String,
        frontendId: String,
      },
      { typeKey: '$type' },
    );

    KingpinsModel = mongoose.model('kingpins', kingpinsSchema);
  }

  {
    const quizSchema = new mongoose.Schema({
      name: String,
      question: String,
      response: String,
    });

    QuizModel = mongoose.model('quiz', quizSchema);
  }

  {
    const sessionsSchema = new mongoose.Schema(
      {
        captcha: {
          type: { $type: String, enum: ['kingpin', 'quiz'] },
          challenge: Schema.Types.Mixed,
        },
        ip: String,
        success: { $type: Boolean, default: false },
        attempts: { $type: Number, default: 0 },
        available: { $type: Boolean, default: true },
        begin: { $type: Date, default: Date.now },
        end: { $type: Date, default: null },
      },
      { typeKey: '$type' },
    );

    SessionsModel = mongoose.model('sessions', sessionsSchema);
  }

  {
    const cusersSchema = new mongoose.Schema(
      {
        appId: { $type: String },
        apiKey: { $type: String },
        role: { $type: String },
      },
      { typeKey: '$type' },
    );

    CUsersModel = mongoose.model('cusers', cusersSchema);
  }
  
  return true;
}

// List first objects
async function findAll(collection, firstObject, nbObjects) {
  onelogs.msg('verbose', 'mdb-gw.findAll');
  onelogs.msg(
    'debug',
    `${collection} : requesting ${nbObjects} objects after ${firstObject} th`,
  );
  let objs = [];

  const skipObjects = firstObject - 1;

  const model = await getModel(collection);
  if (model === null) {
    return null;
  }

  try {
    objs = await model.find({}, '-_id', {
      limit: nbObjects,
      skip: skipObjects,
    });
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

  const model = await getModel(collection);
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

  const model = await getModel(collection);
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

// create an object
async function createObject(collection, infos) {
  onelogs.msg('verbose', 'mdb-gw / createObject');
  let result = null;

  const Model = await getModel(collection);
  if (Model === null) {
    return result;
  }

  let obj = '';

  try {
    const newobj = new Model(infos);
    obj = await newobj.save();
    result = obj;
  }
  catch (e) {
    onelogs.msg('error', e);
    result = null;
  }

  onelogs.msg('debug', util.inspect(obj));
  return result;
}

// put (create or update) an object based on field "name"
async function putObject(collection, infos) {
  onelogs.msg('verbose', 'mdb-gw / putObject');
  let result = null;

  const Model = await getModel(collection);
  if (Model === null) {
    return null;
  }

  let obj = null;

  try {
    const currentObj = await findObject(collection, infos.name);
    if (currentObj === null) {
      onelogs.msg('debug', 'creating new object');
      const newobj = new Model(infos);
      obj = await newobj.save();
    }
    else {
      onelogs.msg('debug', 'updating object');
      for (const [key, value] of Object.entries(currentObj)) {
        currentObj[key] = value;
      }
      obj = await currentObj.save();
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

// delete object based on field "name"
async function deleteObject(collection, id) {
  onelogs.msg('verbose', 'mdb-gw / deleteObject');
  onelogs.msg('debug', `collection: ${collection}, id: ${id}`);
  let result = false;

  const Model = await getModel(collection);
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

  const Model = await getModel(collection);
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

async function getRandomObjects(collection, nbObjects) {
  onelogs.msg('verbose', 'mdb-gw / getRandomObject');
  let objs = null;

  if (!Number.isInteger(nbObjects) || nbObjects < 1) {
    return null;
  }

  const model = await getModel(collection);
  if (model === null) {
    return null;
  }

  try {
    objs = await model.aggregate([{ $sample: { size: nbObjects } }]);
  }
  catch (e) {
    onelogs.msg('debug', e);
    objs = null;
  }

  onelogs.msg('debug', `getObject: ${util.inspect(objs)}`);
  return objs;
}

async function count(collection) {
  onelogs.msg('verbose', 'mdb-gw / count');
  let nb = null;

  const model = await getModel(collection);
  if (model === null) {
    return null;
  }

  try {
    nb = await model.estimatedDocumentCount();
  }
  catch (e) {
    onelogs.msg('debug', e);
  }

  onelogs.msg('debug', `${collection} / count: ${nb}`);
  return nb;
}

async function findUser(appId, apiKey) {
  onelogs.msg('verbose', 'mdb-gw / findUser');
  let obj = null;

  const model = await getModel('cusers');
  if (model === null) {
    return null;
  }

  try {
    obj = await model.findOne({ appId, apiKey });
    onelogs.msg('debug', `findOne result: ${util.inspect(obj)}`);
  }
  catch (e) {
    onelogs.msg('debug', e);
    obj = null;
  }

  onelogs.msg('debug', `findObject: ${util.inspect(obj)}`);
  if (!obj) {
    return null;
  }
  return obj.role;
}

async function distinctValues(collection, field) {
  onelogs.msg('verbose', 'mdb-gw / distinct field values');

  const model = await getModel(collection);
  if (model === null) {
    return null;
  }

  let distinct = null;
  try {
    distinct = await model.distinct(field);
  }
  catch (e) {
    onelogs.msg('debug', e);
  }

  onelogs.msg(
    'debug',
    `${collection} / ${field} => distinct values: ${distinct}`,
  );

  return distinct;
}

export default {
  start,
  findAll,
  getObject,
  findObject,
  createObject,
  putObject,
  deleteObject,
  deleteAllObjects,
  getRandomObjects,
  count,
  findUser,
  distinctValues,
};
