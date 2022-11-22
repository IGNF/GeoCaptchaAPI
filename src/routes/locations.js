import express from 'express';
import util from 'util';
import onelogs from '../utils/onelogs.js';
import asyncMiddleware from '../utils/async-wrapper.js';
import mdb from '../backend/mdb-gw.js';

const locations = express.Router();

locations.use((req, res, next) => {
  onelogs.onelogs.msg('debug', onelogs.fmtRequest(req));

  next();
});

locations.get('/', asyncMiddleware(async (req, res) => {
  onelogs.onelogs.msg('verbose', 'locations.get');
  let status;
  let result;
  let firstObject = 0;
  let nbObjects = 0;

  if (req.query.firstObject !== 'undefined') {
    firstObject = req.query.firstObject;
    if (firstObject <= 0) {
      firstObject = 1;
    }
  }

  if (req.query.nbObjects !== 'undefined') {
    nbObjects = req.query.nbObjects;
    if (nbObjects < 0) {
      nbObjects = 0;
    }
  }

  if (nbObjects > 20) {
    result = 404;
    status = 'nbObjects not between 1 and 20';
    onelogs.onelogs.msg('verbose', status);
    res.status(status).send(result);
  }

  try {
    const locs = await mdb.findAll('locations', firstObject, nbObjects);
    if (locs !== null) {
      status = 200;
      result = locs;
    }
    else {
      status = 404;
      result = 'no object available';
    }
  }
  catch (err) {
    result = 500;
    onelogs.onelogs.msg('verbose', err);
    result = err;
  }

  onelogs.onelogs.msg('debug', `result locations.get: ${util.inspect(result)}`);
  res.status(status).send(result);
}));

locations.post('/', asyncMiddleware(async (req, res) => {
  onelogs.onelogs.msg('verbose', 'locations.post');
  let status;
  let result;

  onelogs.onelogs.msg('debug', onelogs.fmtRequest(req));

  if (!req.body.name) {
    status = 404;
    result = 'no name in params';
    onelogs.onelogs.msg('debug', result);
    res.status(status).send(result);
    return false;
  }

  if (!req.body.x && !req.body.y) {
    status = 404;
    result = 'no coordinates in params';
    onelogs.onelogs.msg('debug', result);
    res.status(status).send(result);
    return false;
  }

  if (!req.body.ids || !Array.isArray(req.body.ids) || req.body.ids.length !== 4) {
    status = 404;
    result = 'no ids in params';
    onelogs.onelogs.msg('debug', result);
    res.status(status).send(result);
    return false;
  }

  if (!req.body.context) {
    status = 404;
    result = 'no context in params';
    onelogs.onelogs.msg('debug', result);
    res.status(status).send(result);
    return false;
  }

  try {
    const bres = await mdb.putObject('locations', req.body);
    if (bres) {
      status = 200;
      result = 'upload success';
      onelogs.onelogs.msg('debug', 'upload success');
    }
    else {
      status = 500;
      result = 'upload failed';
      onelogs.onelogs.msg('debug', result);
    }
  }
  catch (err) {
    onelogs.onelogs.msg('debug', err);
    status = 500;
    result = err;
  }

  onelogs.onelogs.msg('debug', `result locations.post: ${util.inspect(result)}`);
  res.status(status).json(result);
  return true;
}));

locations.get('/:id', asyncMiddleware(async (req, res) => {
  onelogs.onelogs.msg('verbose', 'locations.get loc');
  let status;
  let result;

  onelogs.onelogs.msg('debug', onelogs.fmtRequest(req));

  const { id } = req.params;
  if (id === 'undefined') {
    onelogs.msg('debug', 'id undefined');
    status = 404;
    result = 'no location ID';
    onelogs.msg('error', result);
    res.status(status).send(result);
    return false;
  }

  onelogs.msg('debug', `id : ${id}`);

  try {
    const loc = await mdb.getObject('locations', id);
    if (loc !== null) {
      result = loc;
      status = 200;
    }
    else {
      result = 'no object';
      status = 404;
    }
  }
  catch (error) {
    result = error;
    status = 500;
  }

  onelogs.msg('debug', `result locations.get id : ${util.inspect(result)}`);
  res.status(status).send(result);
  return true;
}));

// Delete a specific tile
locations.delete('/:id', asyncMiddleware(async (req, res) => {
  onelogs.msg('verbose', 'locations.delete locations');
  let status;
  let result;

  onelogs.msg('debug', onelogs.fmtRequest(req));

  const { id } = req.params;
  if (id === 'undefined') {
    onelogs.msg('debug', 'id undefined');
    status = 404;
    result = 'no location ID';
    onelogs.msg('error', result);
    res.status(status).send(result);
    return false;
  }

  onelogs.msg('debug', `id : ${id}`);

  try {
    const delStatus = await mdb.deleteObject('locations', id);
    if (delStatus) {
      status = 200;
      result = { id };
    }
    else {
      status = 404;
      result = `deleting location ${id} failed`;
    }
  }
  catch (e) {
    status = 500;
    result = e;
  }

  res.status(status).send(result);
  return true;
}));

export default locations;
