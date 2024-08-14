import api from '../api.js';
import request from 'supertest-with-proxy';
import app from '../../src/app.js';
import sinon from 'sinon';
import mongoose from 'mongoose';
import * as Minio from 'minio';
import onelogs from '../../src/utils/onelogs.js';
onelogs.setLogLevel('debug');

describe('HEALTH TEST SUITE', function () {
  context('Backends available', function () {
    let sandbox = null;
    before('stubbing backends', function init_ok_backends() {
      sandbox = sinon.createSandbox();

      // Mongoose stub
      sandbox.stub(mongoose, 'connect').callsFake(async () => {
        return true;
      });
      const stubEstimatedDocumentCount = sandbox.stub(
        mongoose.Model,
        'estimatedDocumentCount',
      );
      stubEstimatedDocumentCount.callsFake(async () => {
        onelogs.msg('debug', 'retournera 20');
        return 20;
      });

      // Minio stub
      const stubBucketExists = sandbox.stub(
        Minio.Client.prototype,
        'bucketExists',
      );
      stubBucketExists.withArgs('tiles').callsFake(async () => {
        return true;
      });
    });
    it('responds backends OK', async function () {
      //await request(app)
      await api.endpoint
        .get('/api/v1/health')
        .proxy(api.proxy)
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"health":"OK"/)
        .expect(/"db":"OK"/)
        .expect(/"objects":"OK"/);
    });
    after('reset ok backends', function reset_ok_backends() {
      sandbox.restore();
    });
  });
});
