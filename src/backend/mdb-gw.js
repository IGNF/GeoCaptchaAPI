import mongoose from 'mongoose';
import util from 'util';
import onelogs from '../utils/onelogs.js';
import oneglobals from '../utils/oneglobals.js';
import token from '../utils/tokens.js';

// MongoDB instance available
let BInit = false;
// MongoDB connexion
let uriMongo = null;
let optionsMongo = null;

let modeles = [];

// // Quiz Model
// let QuizModel = null;
// // Sessions Model
// let SessionsModel = null;
// // cUsers Model
// let CUsersModel = null;
// // kingpins Model
// let KingpinsModel = null;

async function start() {
  onelogs.msg('debug', `Mongo URI connection : ${uriMongo}`);
  onelogs.msg(
    'debug',
    `Mongo Options connection : ${util.inspect(optionsMongo)}`,
  );

  while (!connect()) {
    return start();
  }

  return true;
}

async function connect() {
  init();
  try {
    await mongoose.connect(uriMongo, optionsMongo);
    onelogs.msg('info', 'Database Connected Successfully!!');
    return true;
  }
  catch (error) {
    onelogs.msg('error', 'Could not connect to the database');
    onelogs.msg('error', error);
    return false;
  }
}

function init() {
  if (oneglobals.get('MDB_CLUSTER_CONNECTION') === 'false') {
    uriMongo = `mongodb://${oneglobals.get('MDB_DATABASE_SERVER')}:${oneglobals.get('MDB_DATABASE_PORT')}/${oneglobals.get('MDB_DATABASE_NAME')}`;
    optionsMongo = {
      auth: {
        username: oneglobals.get('MDB_DATABASE_USER'),
        password: oneglobals.get('MDB_DATABASE_PASSWORD'),
      },
    };
  }
  else {
    uriMongo = `mongodb+srv://${oneglobals.get('MDB_DATABASE_SERVER')}/${oneglobals.get('MDB_DATABASE_NAME')}`;
    optionsMongo = {
      auth: {
        username: oneglobals.get('MDB_DATABASE_USER'),
        password: oneglobals.get('MDB_DATABASE_PASSWORD'),
      },
      authSource: 'admin',
    };
  }
}

async function getModel(collection) {
  onelogs.msg('verbose', 'mdb-gw / getModel');

  //TODO : reprendre le test de dispo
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

  if (collection in modeles) {
    return modeles[collection];
  }
  else {
    onelogs.msg('error', `no collection : ${collection}`);
    return null;
  }
}

async function loadModel(name, schema, options) {
  const mongooseSchema = new mongoose.Schema(schema, options);

  modeles[name] = mongoose.model(name, mongooseSchema);
  onelogs.msg('debug', '${name} initialized');
}

// List first objects
async function findAll(collection, firstObject, nbObjects) {
  onelogs.msg('verbose', 'mdb-gw.findAll');
  onelogs.msg(
    'debug',
    `${collection} : requesting ${nbObjects} objects after ${firstObject} th`,
  );
  let objs = [];

  if (firstObject < 1) {
    return null;
  }
  const skipObjects = firstObject - 1;

  const model = await getModel(collection);
  if (model === null) {
    return null;
  }

  try {
    objs = await model.find({}, null, {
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

// List first objects
async function findAllNoRestriction(collection) {
  onelogs.msg('verbose', 'mdb-gw.findAllNoRestriction');
  onelogs.msg('debug', `iterating over ${collection}`);
  let objs = [];

  const model = await getModel(collection);
  if (model === null) {
    return null;
  }

  try {
    objs = await model.find({});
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

  // see undefined behavior : https://mongoosejs.com/docs/api/model.html#Model.findById()
  if (id === null || id === undefined) {
    return null;
  }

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

async function findObjectByName(collection, name) {
  onelogs.msg('verbose', 'mdb-gw / findObjectByName');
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

  onelogs.msg('debug', `findObjectByName: ${util.inspect(obj)}`);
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

// put (create or update)
async function putObject(collection, infos) {
  onelogs.msg('verbose', 'mdb-gw / putObject');
  let result = null;

  const Model = await getModel(collection);
  if (Model === null) {
    return null;
  }

  let obj = null;

  try {
    const currentObj = await getObject(collection, infos._id);
    if (currentObj === null) {
      onelogs.msg('debug', 'creating new object');
      const newobj = new Model(infos);
      obj = await newobj.save();
    }
    else {
      onelogs.msg('debug', 'updating object');
      for (const [key, value] of Object.entries(infos)) {
        currentObj[key] = value;
      }
      obj = await currentObj.save();
    }

    result = obj;
  }
  catch (e) {
    onelogs.msg('error', e);
    result = null;
  }

  onelogs.msg('debug', util.inspect(obj));
  return result;
}

// delete object based on field "name"
async function deleteObjectByName(collection, name) {
  onelogs.msg('verbose', 'mdb-gw / deleteObjectByName');
  onelogs.msg('debug', `collection: ${collection}, name: ${name}`);
  let result = false;

  const Model = await getModel(collection);
  if (Model === null) {
    return null;
  }

  try {
    const elem = await Model.findOneAndDelete({ name });
    onelogs.msg('debug', `deleting object ${name} : ${elem}`);
    if (elem !== null) {
      onelogs.msg('debug', `delete object ok: ${name}`);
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

// delete object based on field "id"
async function deleteObjectById(collection, id) {
  onelogs.msg('verbose', 'mdb-gw / deleteObjectById');
  onelogs.msg('debug', `collection: ${collection}, id: ${id}`);
  let result = false;

  const Model = await getModel(collection);
  if (Model === null) {
    return null;
  }

  try {
    const elem = await Model.findOneAndDelete({ _id: id });
    if (elem !== null) {
      result = true;
    }
    else {
      onelogs.msg('debug', `object not deleted: ${id}`);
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

async function deleteObjectsInInterval(collection, begin, end) {
  onelogs.msg('verbose', 'mdb-gw / deleteObjectsInInterval');
  let result = null;

  const Model = await getModel(collection);
  if (Model === null) {
    return result;
  }

  try {
    const nb = await Model.deleteMany({
      updatedAt: { $gt: begin, $lt: end },
    });
    onelogs.msg('debug', `nb objects deleted : ${nb.deletedCount}`);
    result = nb.deletedCount;
  }
  catch (e) {
    onelogs.msg('error', e);
  }

  return result;
}

async function getRandomObjects(collection, nbObjects) {
  onelogs.msg('verbose', 'mdb-gw / getRandomObjects');
  let objs = null;
  const count = parseInt(nbObjects);

  if (!Number.isInteger(count) || count < 1 || count > 1000) {
    return null;
  }

  const model = await getModel(collection);
  if (model === null) {
    return null;
  }

  try {
    objs = await model.aggregate([
      { $match: { inactive: false } },
      { $sample: { size: count } },
    ]);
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
  onelogs.msg('debug', util.inspect(model));

  try {
    nb = await model.estimatedDocumentCount();
    onelogs.msg('debug', `estimatedDocumentCount: ${nb}`);
  }
  catch (e) {
    onelogs.msg('debug', e);
    nb = null;
  }

  onelogs.msg('debug', `${collection} / count: ${nb}`);
  return nb;
}

async function validateUserCredentials(appId, apiKey) {
  onelogs.msg('verbose', 'mdb-gw / findUserCredentials');
  let obj = null;

  const model = await getModel(oneglobals.get('COLLECTION_CUSERS'));
  if (model === null) {
    return null;
  }
  let validation = false;
  try {
    obj = await model.findOne({ appId });
    onelogs.msg('debug', `findOne valid user : ${util.inspect(obj)}`);
    validation = await token.verifyKey(apiKey, obj.apiKey);
  }
  catch (e) {
    onelogs.msg('debug', e);
    obj = null;
  }
  if (validation) {
    onelogs.msg('debug', `findUserCredentials: ${util.inspect(obj)}`);
    return obj.role;
  }
  else {
    return null;
  }
}

async function findUser(appId) {
  onelogs.msg('verbose', 'mdb-gw / findUser');
  let obj = null;

  const model = await getModel(oneglobals.get('COLLECTION_CUSERS'));
  if (model === null) {
    return null;
  }

  try {
    obj = await model.findOne({ appId });
    onelogs.msg('debug', `findOne result: ${util.inspect(obj)}`);
  }
  catch (e) {
    onelogs.msg('debug', e);
    obj = null;
  }

  onelogs.msg('debug', `findUser: ${util.inspect(obj)}`);
  if (!obj) {
    return null;
  }
  return obj;
}

async function deleteUser(appId) {
  onelogs.msg('verbose', 'mdb-gw / deleteUser');
  let result = false;

  const Model = await getModel(oneglobals.get('COLLECTION_CUSERS'));
  if (Model === null) {
    return null;
  }

  try {
    const elem = await Model.findOneAndDelete({ appId });

    if (elem !== undefined && elem !== null) {
      onelogs.msg('debug', `delete cuser ${appId}`);
      result = true;
    }
    else {
      onelogs.msg('debug', `no cuser ${appId}`);
      result = false;
    }
  }
  catch (e) {
    onelogs.msg('error', e);
    result = false;
  }

  return result;
}
// put inactive at true
async function deactivate(collection, id) {
  onelogs.msg('verbose', 'mdb-gw / deactivate');

  const Model = await getModel(collection);
  if (Model === null) {
    return null;
  }

  try {
    const currentObj = await getObject(collection, id);
    if (currentObj === null) {
      onelogs.msg('no doc found');
      return null;
    }
    else {
      onelogs.msg('debug', 'doc found');
      currentObj['inactive'] = true;
      await currentObj.save();
      return true;
    }
  }
  catch (e) {
    onelogs.msg('error', e);
    return false;
  }
}

export default {
  start,
  getModel,
  loadModel,
  findAll,
  findAllNoRestriction,
  getObject,
  findObjectByName,
  createObject,
  putObject,
  deleteObjectByName,
  deleteObjectById,
  deleteAllObjects,
  deleteObjectsInInterval,
  getRandomObjects,
  count,
  validateUserCredentials,
  findUser,
  deleteUser,
  deactivate,
};
