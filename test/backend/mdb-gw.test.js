import api from '../api.js';

import sinon from 'sinon';
import { expect } from 'chai';
import mongoose from 'mongoose';

import mdb from '../../src/backend/mdb-gw.js';

import onelogs from '../../src/utils/onelogs.js';
onelogs.setLogLevel('debug');

let sandbox = null;
let sessions = null;

describe('MDB-GW TEST SUITE', function () {
  context('testing...', function () {
    before('init ok stubbing', async function () {
      if (api.is_backends_mocked()) {
        sandbox = sinon.createSandbox();
        sandbox.stub(mongoose, 'connect').returns(true);
        const model = await mdb.getModel('sessions');
        onelogs.msg('debug', `model: ${model}`);
        const modelddd = await mdb.getModel('sessionsddd');
        onelogs.msg('debug', `modelddd: ${modelddd}`);
        sandbox.stub(model, 'estimatedDocumentCount').callsFake(async () => {
          return 1;
        });
      }
    });
    it('sessions exists', async function () {
      expect(sessions).to.not.be.a(null);
    });
    it('responds not existing sessionsddd collection', async function () {
      const count = await mdb.count('sessionsddd');
      if (count === null) {
        return new Error('sessionsddd responds...');
      }
    });
    after('restore stubbed', function () {
      if (api.is_backends_mocked()) {
        // completely restore all fakes created through the sandbox
        sandbox.restore();
      }
    });
  });

  context('getModel', function () {
    before('init sandbox stubbing', async function () {
      if (api.is_backends_mocked()) {
        sandbox = sinon.createSandbox();
        sandbox.stub(mongoose, 'connect').returns(true);
      }
      sessions = await mdb.getModel('sessions');
      onelogs.msg('debug', `sessions : ${sessions}`);
    });

    after('restore stubbed', async function () {
      if (api.is_backends_mocked()) {
        // completely restore all fakes created through the sandbox
        sandbox.restore();
      }
    });

    it('sessions model exists', async function () {
      //const sessions = await mdb.getModel('sessions');
      expect(sessions).to.not.be.a(null);
      //onelogs.msg('debug', `sessions : ${sessions}`);
    });

    /*it('sessionsddd model not existing', async function () {
      const sessions = await mdb.getModel('sessionsddd');
      if (sessions !== null) {
        return new Error('sessionsddd responds...');
      }
    });*/
  });

  /*context('findAll', function () {
    let model = null;
    let refObjs = [
      { id: 1, name: 'coucou' },
      { id: 2, name: 'coucou' },
      { id: 3, name: 'coucou' },
      { id: 4, name: 'coucou' },
      { id: 5, name: 'coucou' },
    ];

    before('init ok stubbing', async function () {
      if (api.is_backends_mocked()) {
        model = await mdb.getModel('sessions');
        sandbox.stub(model, 'find').returns(refObjs);
      }
    });
    it('finds documents of collection', async function (done) {
      const objs = await mdb.findAll('sessions', 3, 15);
      expect(objs).to.be.an('array').that.deep.equals(refObjs);
      done();
    });
    it('finds null of no collection', async function (done) {
      const count = await mdb.findall('sessionsddd', 3, 15);
      if (count !== null) {
        return new Error('sessionsddd responds...');
      }
      done();
    });
    after('restore stubbed', function () {
      if (api.is_backends_mocked()) {
        // completely restore all fakes created through the sandbox
        sandbox.restore();
      }
    });
  });*/
  /*
  context('getObject', function () {
    before('init ok stubbing', async function () {
      if (api.is_backends_mocked()) {
        sandbox = sinon.createSandbox();
        sandbox.stub(mongoose, 'connect').returns(true);
        model = await mdb.getModel('kingpins');
        sandbox
          .stub(model, 'estimatedDocumentCount')
          .callsFake(modelsessions.estimatedDocumentCountOne);
        sandbox.stub(model, 'find').callsFake(modelsessions.findOne);
      }
    });
    it('counts', async function () {
      const count = await mdb.count('sessions');
      expect(count).to.equal(1);
    });
    it('findOne', async function () {
      const count = await mdb.count('sessions');
      if (count === null) {
        return new Error('sessionsddd responds...');
      }
    });
    after('restore stubbed', function () {
      if (api.is_backends_mocked()) {
        // completely restore all fakes created through the sandbox
        sandbox.restore();
      }
    });
  });

  context('findObject', function () {
    before('init ok stubbing', async function () {
      if (api.is_backends_mocked()) {
        sandbox = sinon.createSandbox();
        sandbox.stub(mongoose, 'connect').returns(true);
        model = await mdb.getModel('kingpins');
        sandbox
          .stub(model, 'estimatedDocumentCount')
          .callsFake(modelsessions.estimatedDocumentCountOne);
        sandbox.stub(model, 'find').callsFake(modelsessions.findOne);
      }
    });
    it('counts', async function () {
      const count = await mdb.count('sessions');
      expect(count).to.equal(1);
    });
    it('findOne', async function () {
      const count = await mdb.count('sessions');
      if (count === null) {
        return new Error('sessionsddd responds...');
      }
    });
    after('restore stubbed', function () {
      if (api.is_backends_mocked()) {
        // completely restore all fakes created through the sandbox
        sandbox.restore();
      }
    });
  });

  context('createObject', function () {
    before('init ok stubbing', async function () {
      if (api.is_backends_mocked()) {
        sandbox = sinon.createSandbox();
        sandbox.stub(mongoose, 'connect').returns(true);
        model = await mdb.getModel('kingpins');
        sandbox
          .stub(model, 'estimatedDocumentCount')
          .callsFake(modelsessions.estimatedDocumentCountOne);
        sandbox.stub(model, 'find').callsFake(modelsessions.findOne);
      }
    });
    it('counts', async function () {
      const count = await mdb.count('sessions');
      expect(count).to.equal(1);
    });
    it('findOne', async function () {
      const count = await mdb.count('sessions');
      if (count === null) {
        return new Error('sessionsddd responds...');
      }
    });
    after('restore stubbed', function () {
      if (api.is_backends_mocked()) {
        // completely restore all fakes created through the sandbox
        sandbox.restore();
      }
    });
  });

  context('putObject', function () {
    before('init ok stubbing', async function () {
      if (api.is_backends_mocked()) {
        sandbox = sinon.createSandbox();
        sandbox.stub(mongoose, 'connect').returns(true);
        model = await mdb.getModel('kingpins');
        sandbox
          .stub(model, 'estimatedDocumentCount')
          .callsFake(modelsessions.estimatedDocumentCountOne);
        sandbox.stub(model, 'find').callsFake(modelsessions.findOne);
      }
    });
    it('counts', async function () {
      const count = await mdb.count('sessions');
      expect(count).to.equal(1);
    });
    it('findOne', async function () {
      const count = await mdb.count('sessions');
      if (count === null) {
        return new Error('sessionsddd responds...');
      }
    });
    after('restore stubbed', function () {
      if (api.is_backends_mocked()) {
        // completely restore all fakes created through the sandbox
        sandbox.restore();
      }
    });
  });

  context('deleteObject', function () {
    before('init ok stubbing', async function () {
      if (api.is_backends_mocked()) {
        sandbox = sinon.createSandbox();
        sandbox.stub(mongoose, 'connect').returns(true);
        model = await mdb.getModel('kingpins');
        sandbox
          .stub(model, 'estimatedDocumentCount')
          .callsFake(modelsessions.estimatedDocumentCountOne);
        sandbox.stub(model, 'find').callsFake(modelsessions.findOne);
      }
    });
    it('counts', async function () {
      const count = await mdb.count('sessions');
      expect(count).to.equal(1);
    });
    it('findOne', async function () {
      const count = await mdb.count('sessions');
      if (count === null) {
        return new Error('sessionsddd responds...');
      }
    });
    after('restore stubbed', function () {
      if (api.is_backends_mocked()) {
        // completely restore all fakes created through the sandbox
        sandbox.restore();
      }
    });
  });

  context('deleteAllObjects', function () {
    before('init ok stubbing', async function () {
      if (api.is_backends_mocked()) {
        sandbox = sinon.createSandbox();
        sandbox.stub(mongoose, 'connect').returns(true);
        model = await mdb.getModel('kingpins');
        sandbox
          .stub(model, 'estimatedDocumentCount')
          .callsFake(modelsessions.estimatedDocumentCountOne);
        sandbox.stub(model, 'find').callsFake(modelsessions.findOne);
      }
    });
    it('counts', async function () {
      const count = await mdb.count('sessions');
      expect(count).to.equal(1);
    });
    it('findOne', async function () {
      const count = await mdb.count('sessions');
      if (count === null) {
        return new Error('sessionsddd responds...');
      }
    });
    after('restore stubbed', function () {
      if (api.is_backends_mocked()) {
        // completely restore all fakes created through the sandbox
        sandbox.restore();
      }
    });
  });

  context('getRandomObjects', function () {
    before('init ok stubbing', async function () {
      if (api.is_backends_mocked()) {
        sandbox = sinon.createSandbox();
        sandbox.stub(mongoose, 'connect').returns(true);
        model = await mdb.getModel('kingpins');
        sandbox
          .stub(model, 'estimatedDocumentCount')
          .callsFake(modelsessions.estimatedDocumentCountOne);
        sandbox.stub(model, 'find').callsFake(modelsessions.findOne);
      }
    });
    it('counts', async function () {
      const count = await mdb.count('sessions');
      expect(count).to.equal(1);
    });
    it('findOne', async function () {
      const count = await mdb.count('sessions');
      if (count === null) {
        return new Error('sessionsddd responds...');
      }
    });
    after('restore stubbed', function () {
      if (api.is_backends_mocked()) {
        // completely restore all fakes created through the sandbox
        sandbox.restore();
      }
    });
  });

  context('count', function () {
    before('init ok stubbing', async function () {
      if (api.is_backends_mocked()) {
        sandbox = sinon.createSandbox();
        sandbox.stub(mongoose, 'connect').returns(true);
        model = await mdb.getModel('kingpins');
        sandbox
          .stub(model, 'estimatedDocumentCount')
          .callsFake(modelsessions.estimatedDocumentCountOne);
        sandbox.stub(model, 'find').callsFake(modelsessions.findOne);
      }
    });
    it('counts', async function () {
      const count = await mdb.count('sessions');
      expect(count).to.equal(1);
    });
    it('findOne', async function () {
      const count = await mdb.count('sessions');
      if (count === null) {
        return new Error('sessionsddd responds...');
      }
    });
    after('restore stubbed', function () {
      if (api.is_backends_mocked()) {
        // completely restore all fakes created through the sandbox
        sandbox.restore();
      }
    });
  });

  context('findUser', function () {
    before('init ok stubbing', async function () {
      if (api.is_backends_mocked()) {
        sandbox = sinon.createSandbox();
        sandbox.stub(mongoose, 'connect').returns(true);
        model = await mdb.getModel('kingpins');
        sandbox
          .stub(model, 'estimatedDocumentCount')
          .callsFake(modelsessions.estimatedDocumentCountOne);
        sandbox.stub(model, 'find').callsFake(modelsessions.findOne);
      }
    });
    it('counts', async function () {
      const count = await mdb.count('sessions');
      expect(count).to.equal(1);
    });
    it('findOne', async function () {
      const count = await mdb.count('sessions');
      if (count === null) {
        return new Error('sessionsddd responds...');
      }
    });
    after('restore stubbed', function () {
      if (api.is_backends_mocked()) {
        // completely restore all fakes created through the sandbox
        sandbox.restore();
      }
    });
  });

  context('backend unavailable', function () {
    before('init ko stubbing', async function () {
      if (api.is_backends_mocked()) {
        sandbox = sinon.createSandbox();
        sandbox.stub(mongoose, 'connect').returns(true);
        const model = await mdb.getModel('sessions');
        sandbox
          .stub(model, 'estimatedDocumentCount')
          .callsFake(modelsessions.estimatedDocumentCountNull);
      }
    });
    it('responds backends KO', async function () {
      const count = await mdb.count('sessions');
      expect(count).to.be.a('null');
    });
    after('restore stubbed', function () {
      if (api.is_backends_mocked()) {
        // completely restore all fakes created through the sandbox
        sandbox.restore();
      }
    });
  });
  */
});
