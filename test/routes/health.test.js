import api from '../api.js';

import sinon from 'sinon';

import mongoose from 'mongoose';
import * as Minio from 'minio';

import onelogs from '../../src/utils/onelogs.js';
//onelogs.setLogLevel('debug');

describe('HEALTH TEST SUITE', function () {
  context('Backends available', function () {
    let sandbox = null;
    before('stubbing backends', function init_ok_backends() {
      if (api.is_backends_mocked()) {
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
      }
    });
    it('responds backends OK', async function () {
      await api.endpoint
        .get(`${api.base_path}/health`)
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"health":"OK"/)
        .expect(/"db":"OK"/)
        .expect(/"objects":"OK"/);
    });
    after('reset ok backends', function reset_ok_backends() {
      if (api.is_backends_mocked()) {
        sandbox.restore();
      }
    });
  });

  context('with unavailable db service', function () {
    let sandbox = null;
    before('init no db backends', function init_nodb_backends() {
      if (api.is_backends_mocked()) {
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
          onelogs.msg('debug', 'retournera null');
          return null;
        });

        // Minio stub
        const stubBucketExists = sandbox.stub(
          Minio.Client.prototype,
          'bucketExists',
        );
        stubBucketExists.withArgs('tiles').callsFake(async () => {
          return true;
        });
      }
    });
    it('responds objects service OK, db service KO', async function () {
      await api.endpoint
        .get(`${api.base_path}/health`)
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"health":"OK"/)
        .expect(/"db":"KO"/)
        .expect(/"objects":"OK"/);
    });
    after('reset nodb backends', function reset_nodb_backends() {
      if (api.is_backends_mocked()) {
        sandbox.restore();
      }
    });
  });

  context('with unavailable objects service', function () {
    let sandbox = null;
    before('init no s3 backend', function init_nos3_backend() {
      if (api.is_backends_mocked()) {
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
          return 20;
        });

        // Minio stub
        const stubBucketExists = sandbox.stub(
          Minio.Client.prototype,
          'bucketExists',
        );
        stubBucketExists.withArgs('tiles').callsFake(async () => {
          return false;
        });
      }
    });
    it('responds objects service KO', async function () {
      await api.endpoint
        .get(`${api.base_path}/health`)
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"health":"OK"/)
        .expect(/"db":"OK"/)
        .expect(/"objects":"KO"/);
    });
    after('reset mock backends', function reset_mock_backends() {
      if (api.is_backends_mocked()) {
        sandbox.restore();
      }
    });
  });
});
