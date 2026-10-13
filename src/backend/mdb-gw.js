import mongoose from 'mongoose';
import util from 'util';
import onelogs from '../utils/onelogs.js';
import oneglobals from '../utils/oneglobals.js';

const TIMESTAMP_MS_MIN = 915145200000;
const TIMESTAMP_MS_MAX = 7258114800000;
let modeles = new Map();

/**
 * Establishes a connection to MongoDB if one is not already active.
 *
 * Uses the database configuration provided by the global configuration service and initializes a
 * Mongoose connection.
 *
 * @async
 * @returns {Promise<boolean>} `true` when MongoDB is connected or was successfully connected,
 * otherwise `false`.
 */
async function start() {
  onelogs.msg('info', { function: 'mdb-gw / start' });
  if (mongoose.connection.readyState !== 1) {
    mongoose;
    const { uriMongo, optionsMongo } = init();
    try {
      await mongoose.connect(uriMongo, optionsMongo);
      onelogs.msg('info', { msg: 'Database Connected Successfully!!' });
      return true;
    }
    catch (err) {
      onelogs.msg('error', { msg: 'Could not connect to the database' });
      onelogs.msg('error', err.message);
      return false;
    }
  }
  onelogs.msg('debug', { msg: 'Database already Connected ' });
  return true;
}

/**
 * Builds the MongoDB connection URI and Mongoose connection options from the application database
 * configuration.
 *
 * Supports both single-node MongoDB connections and MongoDB cluster connections using the
 * `mongodb+srv` protocol.
 *
 * @returns {{uriMongo: string, optionsMongo: object}} MongoDB connection URI and options suitable
 * for `mongoose.connect()`.
 */
function init() {
  onelogs.msg('info', { function: 'mdb-gw / init' });
  let uriMongo = null;
  let optionsMongo = null;
  if (oneglobals.get('MDB_CLUSTER_CONNECTION') === false) {
    onelogs.msg('debug', 'Mongo single node connection');
    uriMongo = `mongodb://${oneglobals.get('MDB_DATABASE_SERVER')}:${oneglobals.get(
      'MDB_DATABASE_PORT',
    )}/${oneglobals.get('MDB_DATABASE_NAME')}`;
    optionsMongo = {
      serverSelectionTimeoutMS: 2000,
      auth: {
        username: oneglobals.get('MDB_DATABASE_USER'),
        password: oneglobals.get('MDB_DATABASE_PASSWORD'),
      },
    };
  }
  else {
    onelogs.msg('debug', 'Mongo  mongodb+srv connection');
    uriMongo = `mongodb+srv://${oneglobals.get('MDB_DATABASE_SERVER')}/${oneglobals.get('MDB_DATABASE_NAME')}`;
    optionsMongo = {
      serverSelectionTimeoutMS: 2000,
      auth: {
        username: oneglobals.get('MDB_DATABASE_USER'),
        password: oneglobals.get('MDB_DATABASE_PASSWORD'),
      },
      authSource: 'admin',
    };
  }
  onelogs.msg('debug', { uriMongo, optionsMongo: { ...optionsMongo } });
  return { uriMongo, optionsMongo };
}

/**
 * Retrieves a registered Mongoose model by collection/model name.
 *
 * Ensures that the MongoDB connection is established before accessing the registered model.
 *
 * @async
 * @param {string} collection - Name of the registered Mongoose model.
 * @returns {Promise<import('mongoose').Model|null>} The registered model, or `null` when no model
 * is registered for the name.
 */
async function getModel(collection) {
  onelogs.msg('info', { function: 'mdb-gw / getModel' });

  await start();

  if (modeles.has(collection)) {
    return modeles.get(collection);
  }
  else {
    onelogs.msg('error', { msg: `no collection : ${collection}` });
    return null;
  }
}

/**
 * Creates and registers a Mongoose model in the gateway model registry.
 *
 * @param {string} name - Name used to register the Mongoose model.
 * @param {object} schema - Mongoose schema definition.
 * @param {object} [options] - Optional Mongoose schema options.
 * @returns {void}
 */
function loadModel(name, schema, options) {
  const mongooseSchema = new mongoose.Schema(schema, options);

  modeles.set(name, mongoose.model(name, mongooseSchema));
  onelogs.msg('debug', { 'load Model': `${name} loaded` });
}

/**
 * Retrieves a paginated list of documents from a model.
 *
 * Uses an offset-based pagination strategy where `firstObject` is one-based and `nbObjects`
 * specifies the maximum number to return.
 *
 * @async
 * @param {string} collection - Name of the registered Mongoose model.
 * @param {number} firstObject - One-based index of the first document to retrieve.
 * @param {number} nbObjects - Maximum number of documents to return.
 * @returns {Promise<Array<object>|null>} Matching documents, or `null` when the starting position
 * or model is invalid.
 * @throws {Error} When the database query fails.
 */
async function findAll(collection, firstObject, nbObjects) {
  onelogs.msg('info', { function: 'mdb-gw.findAll' });
  onelogs.msg('debug', { msg: `${collection} : requesting ${nbObjects} objects after ${firstObject} th` });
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

/**
 * Retrieves every document fom the specified model without pagination or filtering.
 *
 * /!\ This operation can return a very large number of documents and should be therefore be used
 * with caution.
 *
 * @async
 * @param {string} collection - Name of the registered Mongoose model.
 * @returns {Promise<Array<object>|null>} All documents in model, or `null` when the model is not
 * registered.
 * @throws {Error} When the database query fails
 */
async function findAllNoRestriction(collection) {
  onelogs.msg('info', { function: 'mdb-gw.findAllNoRestriction' });
  onelogs.msg('debug', { msg: `iterating over ${collection}` });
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

/**
 * Retrieves a page of documents using an `updatedAt` timestamp cursor.
 *
 * Supports ascending (`olderFirst`) and descending (`newerFirst`) pagination. The cursor must be a
 * timestamp in milliseconds within the supported timestamp range.
 *
 * @async
 * @param {string} collection - Name of the registered Mongoose model.
 * @param {number} cursor - Timestamp in milliseconds used as the pagination cursor.
 * @param {'olderFirst'|'newerFirst'} order - Pagination direction. Any value other than
 * `olderFirst` is currently treated as `newerFirst`.
 * @param {string[]|object|null} fields - Mongoose field projection specifying which fields should be
 * returned.
 * @param {number} nbObjects - Maximum number of documents to return.
 * @returns {Promise<Array<object>|null>} A page of matching documents, or `null` when the model is
 * not registered.
 * @throws {Error} When the cursor is invalid or the database query fails.
 */
async function findPage(collection, cursor, order, fields, nbObjects) {
  onelogs.msg('info', { function: 'mdb-gw / findPage' });
  let objs = [];

  const model = await getModel(collection);
  if (model === null) {
    return null;
  }
  if (cursor && cursor >= TIMESTAMP_MS_MIN && cursor <= TIMESTAMP_MS_MAX) {
    if (order === 'olderFirst') {
      try {
        objs = await model
          .find({ updatedAt: { $gte: cursor } }, fields, {
            limit: nbObjects,
            hint: { $natural: 1 },
          })
          .sort({ updatedAt: 1 }); // -1 for descending, 1 for ascending;
      }
      catch (e) {
        onelogs.msg('error', e);
        throw new Error(e);
      }
    }
    else {
      // order === newerFirst
      try {
        objs = await model
          .find({ updatedAt: { $lte: cursor } }, fields, {
            limit: nbObjects,
            hint: { $natural: -1 },
          })
          .sort({ updatedAt: -1 }); // -1 for descending, 1 for ascending;
      }
      catch (e) {
        onelogs.msg('error', e);
        throw new Error(e);
      }
    }
  }
  else {
    onelogs.msg('error', `cursor : ${cursor} is not a valid TIMESTAMP_MS`);
    throw new Error(`cursor : ${cursor} is not a valid TIMESTAMP_MS`);
  }

  return objs;
}

/**
 * Retrieves a single document by its MongoDB `_id`.
 *
 * Invalid or missing IDs, missing models, and lookup errors result in a `null` return value.
 *
 * @async
 * @param {string} collection - Name of the registered Mongoose model.
 * @param {string|import('mongoose').Types.ObjectId} id - MongoDB document ID.
 * @returns {Promise<object|null>} The matching document, or `null` when no document is found or
 * the lookup cannot be completed.
 */
async function getObject(collection, id) {
  onelogs.msg('info', { function: 'mdb-gw / getObject' });
  onelogs.msg('debug', { msg: `id: ${id}` });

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

  onelogs.msg('debug', { msg: `getObject: ${util.inspect(obj)}` });
  return obj;
}

/**
 * Retrieves a single document from the specified model by its `name` field.
 * The `_id` field is excluded from the returned document.
 *
 * @param {string} collection - Name of the registered Mongoose Model.
 * @param {string} name - Value of the document's `name` field.
 * @returns {Promise<object|null>} The matching document without `_id`, or `null` when no matching
 * document is found or the query fails.
 */
async function findObjectByName(collection, name) {
  onelogs.msg('info', { function: 'mdb-gw / findObjectByName' });
  onelogs.msg('debug', { msg: `name: ${name}` });

  let obj = null;

  const model = await getModel(collection);
  if (model === null) {
    return null;
  }

  try {
    obj = await model.findOne(
      {
        name,
      },
      '-_id',
    );
    onelogs.msg('debug', { msg: `findOne result: ${util.inspect(obj)}` });
  }
  catch (e) {
    onelogs.msg('debug', e);
    obj = null;
  }

  onelogs.msg('debug', { msg: `findObjectByName: ${util.inspect(obj)}` });
  return obj;
}

/**
 * Creates and persists a new document using the specified Mongoose model.
 *
 * @async
 * @param {string} collection - Name of the registered Mongoose model.
 * @param {object} infos - Document data to create.
 * @returns {Promise<object|null>} The newly created document, or `null` when the model is
 * unavailable or creation fails.
 */
async function createObject(collection, infos) {
  onelogs.msg('info', { function: 'mdb-gw / createObject' });
  let result = null;

  const Model = await getModel(collection);
  if (Model === null) {
    return result;
  }

  let obj = '';

  try {
    const newObj = new Model(infos);
    obj = await newObj.save();
    result = obj;
  }
  catch (e) {
    if (e.code === 11000) {
      onelogs.msg('debug', { msg: `Duplicate entry for ${infos}` });
    }
    onelogs.msg('error', e);
    result = null;
  }

  onelogs.msg('debug', util.inspect(obj));
  return result;
}

/**
 * Creates a document when the specified `_id` does not exist, or updates an existing document
 * before it does.
 *
 * When updating, every property provided in `infos` is assigned to the existing document before it
 * is saved.
 *
 * @async
 * @param {string} collection - Name of the registered Mongoose model.
 * @param {object} infos - Document data. When `_id` is  provided, it is used to determine whether
 * an existing document should be updated.
 * @returns {Promise<object|null>} The created or updated document, or `null` if the operation
 * fails.
 */
async function putObject(collection, infos) {
  onelogs.msg('info', { function: 'mdb-gw / putObject' });
  let result = null;

  const Model = await getModel(collection);
  if (Model === null) {
    return null;
  }

  let obj = null;

  try {
    const currentObj = await getObject(collection, infos._id);
    if (currentObj === null) {
      onelogs.msg('debug', { msg: 'creating new object' });
      const newObj = new Model(infos);
      obj = await newObj.save();
    }
    else {
      onelogs.msg('debug', { msg: 'updating object' });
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

/**
 * Deletes the first document matching the specified `name` field.
 *
 * @async
 * @param {string} collection - Name of the registered Mongoose model.
 * @param {string} name - Name of the document to delete.
 * @returns {Promise<boolean|null>} `true` when a document was deleted, `false` when no document
 * was found or deletion failed, or `null` when the model is unavailable.
 */
async function deleteObjectByName(collection, name) {
  onelogs.msg('info', { function: 'mdb-gw / deleteObjectByName' });
  onelogs.msg('debug', { msg: `collection: ${collection}, name: ${name}` });
  let result = false;

  const Model = await getModel(collection);
  if (Model === null) {
    return null;
  }

  try {
    const elem = await Model.findOneAndDelete({ name });
    onelogs.msg('debug', { msg: `deleting object ${name} : ${elem}` });
    if (elem !== null) {
      onelogs.msg('debug', { msg: `delete object ok: ${name}` });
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

/**
 * Deletes a single document from the specified model by its MongoDB `_id`.
 *
 * @async
 * @param {string} collection - Name of the registered Mongoose model.
 * @param {string|import('mongoose').Types.ObjectId} id - Mongoose document ID.
 * @returns {Promise<boolean|null>} `true` when a document is successfully deleted, `false` when no
 * document is found or deletion fails, or `null` when the model is unavailable.
 */
async function deleteObjectById(collection, id) {
  onelogs.msg('info', { function: 'mdb-gw / deleteObjectById' });
  onelogs.msg('debug', { msg: `collection: ${collection}, id: ${id}` });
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
      onelogs.msg('debug', { msg: `object not deleted: ${id}` });
      result = false;
    }
  }
  catch (e) {
    onelogs.msg('error', e);
    result = false;
  }

  return result;
}

/**
 * Deletes all documents from the specified model.
 *
 * /!\ This operation permanently removes every document in the collection and should therefore be
 * used with caution.
 *
 * @async
 * @param {string} collection - Name of the registered Mongoose model.
 * @returns {Promise<number>} Number of documents deleted, or `-1` when the model is
 * unavailable or the deletion fails.
 */
async function deleteAllObjects(collection) {
  onelogs.msg('info', { function: 'mdb-gw / deleteAllObjects' });
  let result = -1;

  const Model = await getModel(collection);
  if (Model === null) {
    return result;
  }

  try {
    const nb = await Model.deleteMany({});
    onelogs.msg('debug', { msg: `nb objects deleted : ${nb.deletedCount}` });
    result = nb.deletedCount;
  }
  catch (e) {
    onelogs.msg('error', e);
  }

  return result;
}

/**
 * Deletes all document whose `updatedAt` timestamp falls within the specified interval.
 *
 * The interval is exclusive: documents with an `updatedAt` value equal to `begin` or `end` are not
 * deleted.
 *
 * @async
 * @param {string} collection - Name of the registered Mongoose model.
 * @param {number|Date} begin - Lower bound of the `updatedAt` interval.
 * @param {number|Date} end - Upper bound of the `updatedAt` interval.
 * @returns {Promise<number|null>} Number of documents deleted, or `null` when the model is
 * unavailable or deletion fails.
 */
async function deleteObjectsInInterval(collection, begin, end) {
  onelogs.msg('info', { function: 'mdb-gw / deleteObjectsInInterval' });
  let result = null;

  const Model = await getModel(collection);
  if (Model === null) {
    return result;
  }

  try {
    const nb = await Model.deleteMany({
      updatedAt: {
        $gt: begin,
        $lt: end,
      },
    });
    onelogs.msg('debug', { msg: `nb objects deleted : ${nb.deletedCount}` });
    result = nb.deletedCount;
  }
  catch (e) {
    onelogs.msg('error', e);
  }

  return result;
}

/**
 * Retrieves a random selection of active documents from the specified model.
 *
 * Only documents with `inactive` set to `false` are considered. The requested number of document
 * must be between 1 and 1000.
 *
 * @async
 * @param {string} collection - Name of the registered Mongoose model.
 * @param {number|string} nbObjects - Number of random documents to retrieve.
 * @returns {Promise<Array<object>|null>} An array of randomly selected active documents, or `null`
 * when the requested count is invalid, the model is unavailable or the query fails.
 */
async function getRandomObjects(collection, nbObjects) {
  onelogs.msg('info', { function: 'mdb-gw / getRandomObjects' });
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
      {
        $match: {
          inactive: false,
        },
      },
      {
        $sample: {
          size: count,
        },
      },
    ]);
  }
  catch (e) {
    onelogs.msg('debug', e);
    objs = null;
  }

  onelogs.msg('debug', { msg: `getObject: ${util.inspect(objs)}` });
  return objs;
}

/**
 * Estimates the number of documents in the specified model.
 *
 * Uses Mongoose's `estimatedDocumentCount()` method, which provides an estimated document count
 * without applying any filtering criteria.
 *
 * @async
 * @param {string} collection - Name of the registered Mongoose model
 * @returns {Promise<number|null>} The estimated number of documents, or `null` when the model is
 * unavailable or the count operation fails.
 */
async function count(collection) {
  onelogs.msg('info', { function: 'mdb-gw / count' });
  let nb = null;

  const model = await getModel(collection);
  if (model === null) {
    return null;
  }
  onelogs.msg('debug', util.inspect(model));

  try {
    nb = await model.estimatedDocumentCount();
    onelogs.msg('debug', { msg: `estimatedDocumentCount: ${nb}` });
  }
  catch (e) {
    onelogs.msg('debug', e);
    nb = null;
  }

  onelogs.msg('debug', { msg: `${collection} / count: ${nb}` });
  return nb;
}

/**
 * Deactivates a document by setting its `inactive` field to `true`.
 *
 * The document is not deleted from the database; instead, it is marked as inactive and saved.
 * @param {string} collection - Name of the registered Mongoose model.
 * @param {string|import('mongoose').Types.ObjectId} id - MongoDB document ID.
 * @returns {Promise<boolean|null>} `true` when the document is successfully deactivated, `false`
 * when the update fails, or `null` when the model is unavailable or the document is not found.
 */
async function deactivate(collection, id) {
  onelogs.msg('info', { function: 'mdb-gw / deactivate' });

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
      onelogs.msg('debug', { msg: 'doc found' });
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
  findPage,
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
  deactivate,
};
