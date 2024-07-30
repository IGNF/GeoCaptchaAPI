import api from './api.js';

//import onelogs from '../src/utils/onelogs.js';
//onelogs.setLogLevel('debug');

describe('HEALTH TEST SUITE', function () {
  describe('Backends available', function () {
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
  });
});
