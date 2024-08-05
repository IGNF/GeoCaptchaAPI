import api from './api.js';

import sinon from 'sinon';

import mdb from '../src/backend/mdb-gw.js';
import s3gw from '../src/backend/s3-gw.js';

//import onelogs from '../src/utils/onelogs.js';
//onelogs.setLogLevel('debug');

describe('HEALTH TEST SUITE', function () {
  context('Backends available', function () {
    before('init mock backends', function init_mock_backends() {
      sinon.replace(mdb, 'count', sinon.fake.returns(0));
      sinon.replace(s3gw, 'isBucket', sinon.fake.returns(true));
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
      sinon.restore();
    });
  });
  context('with unavailable db service', function () {
    before('init mock s3', function init_mock_s3() {
      sinon.replace(
        mdb,
        'count',
        sinon.fake.throws('no count available for sessions`')
      );
      sinon.replace(s3gw, 'isBucket', sinon.fake.returns(true));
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
      sinon.restore();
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
  });
});
