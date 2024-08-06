import api from './api.js';

import sinon from 'sinon';

import mdb from '../src/backend/mdb-gw.js';
import s3gw from '../src/backend/s3-gw.js';

import mdb_fixtures from './fixtures/mdb.js';
import s3gw_fixtures from './fixtures/s3gw.js';

import onelogs from '../src/utils/onelogs.js';
onelogs.setLogLevel('debug');

//const mdbCountSessionsStub = sinon.stub(mdb, 'count');
//const s3IsBucketTilesStub = sinon.stub(s3gw, 'isBucket');

describe('HEALTH TEST SUITE', function () {
  context('Backends unavailable', function () {
    it('responds backends KO', function (done) {
      api.endpoint
        .get(`${api.base_path}/health`)
        .proxy(api.proxy)
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"health":"OK"/)
        .expect(/"db":"KO"/)
        .expect(/"objects":"KO"/, done);
    });
  });

  /*context('Backends available', function () {
    before('init mock backends', function init_mock_backends() {
      mdbCountSessionsStub.callsFake(mdb_fixtures.count_sessions_zero);
      s3IsBucketTilesStub.callsFake(s3gw_fixtures.isBucket_tiles_ok);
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
    after('reset mock backends', function reset_mock_backends() {
      mdbCountSessionsStub.restore();
      s3IsBucketTilesStub.restore();
    });
  });
  context('with unavailable db service', function () {
    before('init mock s3', function init_mock_s3() {
      mdbCountSessionsStub.callsFake(mdb_fixtures.count_sessions_null);
      s3IsBucketTilesStub.callsFake(s3gw_fixtures.isBucket_tiles_ok);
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
    after('reset mock backends', function reset_mock_backends() {
      mdbCountSessionsStub.restore();
      s3IsBucketTilesStub.restore();
    });
  });
  context('with unavailable objects service', function () {
    before('init mock s3', function init_mock_s3() {
      sinon.replace(mdb, 'count', sinon.fake.returns(10));
      sinon.replace(s3gw, 'isBucket', sinon.fake.returns(false));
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
      sinon.restore();
    });
  });*/
});
