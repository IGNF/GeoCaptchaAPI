import api from './api.js';

import sinon from 'sinon';

import mongoose from 'mongoose';
import * as Minio from 'minio';

import modelsessions from './fixtures/model_sessions.js';

import onelogs from '../src/utils/onelogs.js';
onelogs.setLogLevel('debug');

const sandbox = sinon.createSandbox();

describe('HEALTH TEST SUITE', function () {
  context('Backends available', function () {
    before('init ok backends', function init_ok_backends() {
      if (api.is_backends_mocked()) {
        // Mongoose stubs
        sandbox.stub(mongoose, 'connect').returns(true);
        sandbox.stub(mongoose, 'Schema').returns({});
        const callWithArgs = sandbox.stub(mongoose, 'model');
        callWithArgs
          .withArgs('sessions')
          .returns(new modelsessions.ModelOkSession());
        // MinioJS stubs
        sandbox.stub(Minio.Client.prototype, 'bucketExists').returns(true);
      }
    });
    it('responds backends OK', function (done) {
      api.endpoint
        .get(`${api.base_path}/health`)
        .proxy(api.proxy)
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"health":"OK"/)
        .expect(/"db":"OK"/)
        .expect(/"objects":"OK"/, done);
    });
    after('reset ok backends', function reset_ok_backends() {
      if (api.is_backends_mocked()) {
        sandbox.restore();
      }
    });
  });

  context('with unavailable db service', function () {
    before('init no db backends', function init_nodb_backends() {
      if (api.is_backends_mocked()) {
        // Mongoose stubs
        sandbox.stub(mongoose, 'connect').returns(true);
        sandbox.stub(mongoose, 'Schema').returns({});
        const callWithArgs = sandbox.stub(mongoose, 'model');
        callWithArgs
          .withArgs('sessions')
          .returns(new modelsessions.ModelKoSession());
        // MinioJS stubs
        sandbox.stub(Minio.Client.prototype, 'bucketExists').returns(true);
      }
    });
    it('responds db service KO', function (done) {
      api.endpoint
        .get(`${api.base_path}/health`)
        .proxy(api.proxy)
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"health":"OK"/)
        .expect(/"db":"KO"/)
        .expect(/"objects":"OK"/, done);
    });
    after('reset nodb backends', function reset_nodb_backends() {
      if (api.is_backends_mocked()) {
        sandbox.restore();
      }
    });
  });

  /*context('with unavailable objects service', function () {
    before('init no s3 backend', function init_nos3_backend() {
      // Mongoose stubs
      sandbox.stub(mongoose, 'connect').returns(true);
      sandbox.stub(mongoose, 'Schema').returns({});
      const callWithArgs = sandbox.stub(mongoose, 'model');
      callWithArgs
        .withArgs('sessions')
        .returns(new modelsessions.ModelOkSession());
      // MinioJS stubs
      sandbox.stub(Minio.Client.prototype, 'bucketExists').returns(false);
    });
    it('responds objects service KO', function (done) {
      api.endpoint
        .get(`${api.base_path}/health`)
        .proxy(api.proxy)
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"health":"OK"/)
        .expect(/"db":"OK"/)
        .expect(/"objects":"KO"/, done);
    });
    after('reset mock backends', function reset_mock_backends() {
      if (api.is_backends_mocked()) {
        sandbox.restore();
      }
    });
  });*/
});
