import api from './api.js';

import sinon from 'sinon';

import mdb from '../src/backend/mdb-gw.js';
import s3gw from '../src/backend/s3-gw.js';

import mdb_fixtures from './fixtures/mdb.js';
import s3gw_fixtures from './fixtures/s3gw.js';

//import onelogs from '../src/utils/onelogs.js';
//onelogs.setLogLevel('debug');

describe('HEALTH TEST SUITE', function () {
  context('Backends available', function () {
    before('init mock backends', function init_mock_backends() {
      sinon.stub(mdb, 'count').callsFake(mdb_fixtures.count_sessions_zero);
      sinon.stub(s3gw, 'isBucket').callsFake(s3gw_fixtures.isBucket_tiles_ok);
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
      mdb.count.restore();
      s3gw.isBucket.restore();
    });
  });

  context('with unavailable db service', function () {
    before('init mock s3', function init_mock_s3() {
      sinon.stub(mdb, 'count').callsFake(mdb_fixtures.count_sessions_error);
      sinon.stub(s3gw, 'isBucket').callsFake(s3gw_fixtures.isBucket_tiles_ok);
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
      mdb.count.restore();
      s3gw.isBucket.restore();
    });
  });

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
});
