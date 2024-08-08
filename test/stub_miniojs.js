import api from './api.js';

import sinon from 'sinon';
import { expect } from 'chai';
import * as Minio from 'minio';

import s3gw from '../src/backend/s3-gw.js';

//import onelogs from '../src/utils/onelogs.js';
//onelogs.setLogLevel('debug');

describe('MINIOJS TEST SUITE', function () {
  context('backend available', function () {
    before('init stubbing', function () {
      sinon.stub(Minio.Client.prototype, 'bucketExists').returns(true);
    });
    it('responds backends OK', async function () {
      const btiles = await s3gw.isBucket('tiles');
      expect(btiles).to.be.true;
    });
    it('responds backends KO', async function () {
      Minio.Client.prototype.bucketExists.restore();
      sinon.stub(Minio.Client.prototype, 'bucketExists').returns(false);
      const btiles = await s3gw.isBucket('tiles555');
      expect(btiles).to.be.false;
    });
    after('restore stubbed', function () {
      Minio.Client.prototype.bucketExists.restore();
    });
  });
});
