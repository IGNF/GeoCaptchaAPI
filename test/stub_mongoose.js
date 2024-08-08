import api from './api.js';
import sinon from 'sinon';
import { expect } from 'chai';
import mongoose from 'mongoose';
import mdb from '../src/backend/mdb-gw.js';

import ModelSession from './fixtures/model_sessions.js';

//import onelogs from '../src/utils/onelogs.js';
//onelogs.setLogLevel('debug');

describe('MONGOOSE TEST SUITE', function () {
  context('backend available', function () {
    before('init stubbing', function () {
      const session = new ModelSession();
      sinon.stub(mongoose, 'connect').returns(true);
      sinon.stub(mongoose, 'Schema').returns({});
      sinon.stub(mongoose, 'model').withArgs('sessions').returns(session);
    });
    it('responds backends OK', async function () {
      const count = await mdb.count('sessions');
      expect(count).to.equal(1);
    });
    it('responds backends K0', async function () {
      mongoose.model.restore();
      const err = new Error('stubbing error');
      sinon.stub(mongoose, 'model').withArgs('kingpins').returns(err);
      const count = await mdb.count('kingpins');
      expect(count).to.be.a('null');
    });
    after('restore stubbed', function () {
      mongoose.connect.restore();
      mongoose.Schema.restore();
      mongoose.model.restore();
    });
  });
});
