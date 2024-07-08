import api from './api.js';
import process from 'process';

//import onelogs from '../src/utils/onelogs.js';

//onelogs.setLogLevel('debug');

const API_URL = `${process.env.TEST_ENDPOINT}${process.env.TEST_BASE_URL}`;

describe('UI TEST SUITE', function () {
  describe('Web interface available', function () {
    it('responds Démo GéoCaptcha !', function (done) {
      api.endpoint
        .get('/')
        .proxy(api.proxy)
        .expect(200)
        .expect('Content-Type', /text\/html/)
        .expect(/<title>Démo GéoCaptcha<\/title>/, done);
    });
  });

  describe('Javascript library available', function () {
    it('responds lib.js !', function (done) {
      api.endpoint
        .get('/lib.js')
        .proxy(api.proxy)
        .expect(200)
        .expect('Content-Type', /application\/javascript/)
        .end((err, response) => {
          if (err) return done(err);
          if (response.text.includes(API_URL)) {
            return done();
          }
          else {
            return done(new Error('lib.js not including API URL'));
          }
        });
    });
  });
});
