import api from './api.js';

import sinon from 'sinon';
import { expect } from 'chai';
import mongoose from 'mongoose';

import mdb from '../src/backend/mdb-gw.js';
import modelsessions from './fixtures/model_sessions.js';

import onelogs from '../src/utils/onelogs.js';
onelogs.setLogLevel('debug');

let sandbox = null;

describe('MDB-GW TEST SUITE', function () {
  context('backend available', function () {
    before('init ok stubbing', async function () {
      if (api.is_backends_mocked()) {
        sandbox = sinon.createSandbox();
        sandbox.stub(mongoose, 'connect').callsFake(() => Promise.resolve(true));
        const model = await mdb.getModel('sessions');
        onelogs.msg('debug', `model: ${model}`);
        const modelddd = await mdb.getModel('sessionsddd');
        onelogs.msg('debug', `modelddd: ${modelddd}`);
        sandbox
          .stub(model, 'estimatedDocumentCount')
          .callsFake(modelsessions.estimatedDocumentCountOne);
      }
    });
    it('responds existing sessions collection', async function () {
      const count = await mdb.count('sessions');
      expect(count).to.equal(1);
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
