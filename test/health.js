import api from './api.js';

import sinon from 'sinon';
import { expect } from 'chai';

import mongoose from 'mongoose';
import * as Minio from 'minio';

import s3gw from '../src/backend/s3-gw.js';
import mdb from '../src/backend/mdb-gw.js';

import models from './fixtures/model_sessions.js';

import onelogs from '../src/utils/onelogs.js';
onelogs.setLogLevel('debug');

let stubOkSession = null;
let stubKoSession = null;

describe('HEALTH TEST SUITE', function () {
  context('Backends available', function () {
    before('init ok backends', function init_ok_backends() {
      if (api.is_backends_mocked()) {
        // Mongoose stubs
        const session = new models.ModelOkSession();
        sinon.stub(mongoose, 'connect').returns(true);
        sinon.stub(mongoose, 'Schema').returns({});
        stubOkSession = sinon.stub(mongoose, 'model');
        stubOkSession.withArgs('sessions').returns(session);
        // MinioJS stubs
        sinon.stub(Minio.Client.prototype, 'bucketExists').returns(true);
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
        // Mongoose restoring
        mongoose.connect.restore();
        mongoose.Schema.restore();
        stubOkSession.restore();
        // MinioJS restoring
        Minio.Client.prototype.bucketExists.restore();
      }
    });
  });

  context('with unavailable db service', function () {
    before('init no db backends', function init_nodb_backends() {
      if (api.is_backends_mocked()) {
        // Mongoose stubs
        sinon.stub(mongoose, 'connect').returns(false);
        sinon.stub(mongoose, 'Schema').returns({});
        //const session = new models.ModelKoSession();
        stubKoSession = sinon.stub(mongoose, 'model');
        stubKoSession.withArgs('sessions').returns(null);
        // MinioJS stubs
        sinon.stub(Minio.Client.prototype, 'bucketExists').returns(true);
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
        // Mongoose restoring
        mongoose.connect.restore();
        mongoose.Schema.restore();
        stubKoSession.restore();
        // MinioJS restoring
        Minio.Client.prototype.bucketExists.restore();
      }
    });
  });

  /*
  context('with unavailable objects service', function () {
    before('init mock s3', function init_mock_s3() {
      sinon.stub(mdb, 'count').callsFake(mdb_fixtures.count_sessions_zero);
      sinon.stub(s3gw, 'isBucket').callsFake(s3gw_fixtures.isBucket_tiles_ko);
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
      mdb.count.restore();
      s3gw.isBucket.restore();
    });
  });
  */
});
