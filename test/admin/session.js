import challenge from '../../src/routes/challenge.js';
import api from '../api.js';
import utils from '../utils.js';

const _admin_user = {
  appId: 'admin-test',
  apiKey: 'aiuryaeoiruyaerioayzroiuazyeriouazye',
  role: 'admin',
};

const FALSE_TOKEN_1 =
  'eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..hPnCCdqYFn7rAZERTYUILQ.DUEi54e2NTKzJeOVxMeSOhJK88rWcNs-BaJEHqpnlVipMKhMQY460EemjrRhW17hY0dewiaF3lQ48MUxSFPom0LPSoJeB3K0nx8utAGNmgpsweCoKDrxDSZIg36H3odjUo6fjwnK41FabThsaT2J0A.tTQEQzGuclg9Z5EVO9KrX9Xm8rt_IC9SLG43M6lBxBA';

const _challenge = {};

describe('ADMIN / SESSION TEST SUITE', function () {
  before(
    'generate admin tokens',
    async function prep_admin_captcha_tests() {
      await utils.create_user(_admin_user);
    },
  );

  describe('GET one challenge', function () {
    context('with type kingpin', function () {
      it('responds with challenge ID', function (done) {
        api.endpoint
          .get(`${api.base_path}/challenge`)
          .query({ type: 'kingpin' })
          .proxy(api.proxy)
          .expect(200)
          .expect('Content-Type', /application\/json/)
          .expect(/"challengeId":".*"/)
          .end(async (err, response) => {
            if (err) return done(err);
            _challenge.id = response.body.challengeId;
            return done();
          });
      });
    });
  });

  describe('GET one session generated', function () {
    context('with available parameters', function () {
      it('responds with success', function (done) {
        api.endpoint
          .get(`${api.base_path}/admin/session`)
          .proxy(api.proxy)
          .set('x-app-id', _admin_user.appId)
          .set('x-api-key', _admin_user.apiKey)
          .query({ challengeId: _challenge.id })
          .expect('Content-Type', /application\/json/)
          .expect(/"type":"kingpin"/)
          .expect(/"ip":".*"/)
          .expect(/"success":false/)
          .expect(/"attempts":0/)
          .expect(/"available":true/)
          .expect(/"end":null/)
          .end((err, response) => {
            if (err) return done(err);
            if (isNaN(Date.parse(response.body.session.begin))) {
              return done(new Error('begin : date unavailable'));
            }
            return done();
          });
      });
    });

    context('with inexistant challenge ID', function () {
      it('should return a code HTTP 404', function (done) {
        api.endpoint
          .get(`${api.base_path}/admin/session`)
          .proxy(api.proxy)
          .set('x-app-id', _admin_user.appId)
          .set('x-api-key', _admin_user.apiKey)
          .query({ challengeId: FALSE_TOKEN_1 })
          .expect(401)
          .expect('Content-Type', /application\/json/)
          .expect(/{"msg":".*"}/, done);
      });
    });
  });

  after(
    'delete admin tokens && delete data tests',
    async function end_admin_captcha_tests() {
      await utils.delete_user(_admin_user);
    },
  );
});
