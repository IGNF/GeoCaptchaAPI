import api from './api.js';

import sinon from 'sinon';
import { expect } from 'chai';
import * as Minio from 'minio';

import s3gw from '../src/backend/s3-gw.js';

const sandbox = sinon.createSandbox();

//import onelogs from '../src/utils/onelogs.js';
//onelogs.setLogLevel('debug');

describe('MINIOJS TEST SUITE', function () {
  context('backend available', function () {
    before('init stubbing', function () {
      if (api.is_backends_mocked()) {
        sandbox.stub(Minio.Client.prototype, 'bucketExists').returns(true);
      }
    });
    it('responds backends OK', async function () {
      const btiles = await s3gw.isBucket('tiles');
      expect(btiles).to.be.true;
    });
    it('responds backends KO', async function () {
      if (api.is_backends_mocked()) {
        sandbox.restore();
        sandbox.stub(Minio.Client.prototype, 'bucketExists').returns(false);
      }
      const btiles = await s3gw.isBucket('tiles555');
      expect(btiles).to.be.false;
    });
    after('restore stubbed', function () {
      if (api.is_backends_mocked()) {
        sandbox.restore();
      }
    });
  });
});
