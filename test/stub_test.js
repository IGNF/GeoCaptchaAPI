import api from './api.js';

import sinon from 'sinon';
import { expect } from 'chai';
import mongoose from 'mongoose';

import mdb from '../src/backend/mdb-gw.js';

import onelogs from '../src/utils/onelogs.js';
onelogs.setLogLevel('debug');

let sandbox = null;

describe('TESTING SINON SUITE', function () {
  context('get model', function () {
    before('init ok stubbing', async function () {
      onelogs.msg('debug', 'begin of before');
      if (api.is_backends_mocked()) {
        sandbox = sinon.createSandbox();
        sandbox.stub(mongoose, 'connect').callsFake(() => Promise.resolve(true));
      }
      onelogs.msg('debug', 'end of before');
    });
    it('get model sessions', async function () {
      let model = null;
      try {
        model = await mdb.getModel('sessions');
      }
      catch (err) {
        onelogs.msg('debug', err);
      }
      expect(model).not.to.be.a(null);
    });
    it('get model sessionsddd', async function () {
      const model = await mdb.count('sessionsddd');
      expect(model).to.be.a(null);
    });
    after('restore stubbed', function () {
      if (api.is_backends_mocked()) {
        // completely restore all fakes created through the sandbox
        sandbox.restore();
      }
    });
  });
});
