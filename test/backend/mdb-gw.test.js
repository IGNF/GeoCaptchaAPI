import api from '../api.js';

import sinon from 'sinon';
import { expect } from 'chai';
import mongoose from 'mongoose';

import mdb from '../src/backend/mdb-gw.js';
import modelsessions from '../fixtures/model_sessions.js';

//import onelogs from '../src/utils/onelogs.js';
//onelogs.setLogLevel('debug');

let sandbox = null;
let model = null;

describe('MDB-GW TEST SUITE', function () {
  context('getModel', function () {
    before('init ok stubbing', async function () {
      if (api.is_backends_mocked()) {
        sandbox = sinon.createSandbox();
        sandbox.stub(mongoose, 'connect').returns(true);
      }
    });
    it('sessions model exists', async function () {
      model = await mdb.getModel('sessions');
      expect(model).to.not.be.a(null);
    });
    it('sessionsddd model not existing', async function () {
      const model = await mdb.getModel('sessionsddd');
      if (model === null) {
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

  context('findAll', function () {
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
});
