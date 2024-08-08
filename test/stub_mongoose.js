import api from './api.js';

import sinon from 'sinon';
import { expect } from 'chai';
import mongoose from 'mongoose';

import mdb from '../src/backend/mdb-gw.js';
import modelsessions from './fixtures/model_sessions.js';

const sandbox = sinon.createSandbox();

//import onelogs from '../src/utils/onelogs.js';
//onelogs.setLogLevel('debug');

describe('MONGOOSE TEST SUITE', function () {
  context('backend available', function () {
    before('init ok stubbing', function () {
      if (api.is_backends_mocked()) {
        const session = new modelsessions.ModelOkSession();
        sandbox.stub(mongoose, 'connect').returns(true);
        sandbox.stub(mongoose, 'Schema').returns({});
        sandbox.stub(mongoose, 'model').withArgs('sessions').returns(session);
      }
    });
    it('responds backends OK', async function () {
      const count = await mdb.count('sessions');
      expect(count).to.equal(1);
    });
    after('restore stubbed', function () {
      if (api.is_backends_mocked()) {
        // completely restore all fakes created through the sandbox
        sandbox.restore();
      }
    });
  });

  context('backend unavailable', function () {
    before('init ko stubbing', function () {
      if (api.is_backends_mocked()) {
        sandbox.stub(mongoose, 'connect').returns(true);
        sandbox.stub(mongoose, 'Schema').returns({});
        const callWithArgs = sandbox.stub(mongoose, 'model');
        callWithArgs
          .withArgs('sessions')
          .returns(new modelsessions.ModelOkSession());
        callWithArgs
          .withArgs('sessionsdddd')
          .returns(new modelsessions.ModelKoSession());
      }
    });
    it('responds backends K0', async function () {
      const count = await mdb.count('sessionsdddd');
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
