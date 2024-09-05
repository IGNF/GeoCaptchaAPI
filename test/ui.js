import api from './api.js';
import oneglobals from '../src/utils/oneglobals.js';

const API_URL = `${oneglobals('TEST_ENDPOINT')}${oneglobals('TEST_BASE_URL')}`;

describe('UI TEST SUITE', function () {
  describe('Web interface available', function () {
    it('responds Démo GéoCaptcha !', function (done) {
      api.endpoint
        .get(`${api.base_path}/`)
        .proxy(api.proxy)
        .expect(200)
        .expect('Content-Type', /text\/html/)
        .expect(/<title>GéoCaptcha - Démo<\/title>/, done);
    });
  });

  describe('Web interface redirection available', function () {
    it('responds HTTP redirect Démo GéoCaptcha !', function (done) {
      api.endpoint
        .get(`${api.base_path}`)
        .proxy(api.proxy)
        .expect(301)
        .expect('Content-Type', /text\/html/)
        .expect(/href="\/api\/v1\//, done);
    });
  });

  describe('Javascript library available', function () {
    it('responds lib.js !', function (done) {
      api.endpoint
        .get(`${api.base_path}/lib.js`)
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
