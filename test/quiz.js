import api from './api.js';

import { Buffer } from 'buffer';

import oneglobals from '../src/utils/oneglobals.js';
import utils from './utils.js';
import tokens from '../src/utils/tokens.js';
import mdb from '../src/backend/mdb-gw.js';
//import onelogs from '../src/utils/onelogs.js';

//onelogs.setLogLevel('debug');

const _challenge = {};

const _application_user = {
  appId: 'app-test-captcha',
  apiKey: 'aiuryaeoiruyaerioayzroiuazyeriouazye',
  role: 'private',
};

describe('QUIZ CHALLENGE TEST SUITE', function () {
  describe('GET one challenge', function () {
    context('with type quiz', function () {
      it('responds with challenge ID', function (done) {
        api.endpoint
          .get(`${api.base_path}/challenge`)
          .query({ type: 'quiz' })
          .proxy(api.proxy)
          .expect(200)
          .expect('Content-Type', /application\/json/)
          .expect(/"challengeId":".*"/)
          .end(async (err, response) => {
            if (err) return done(err);
            _challenge.id = response.body.challengeId;
            const payload = await tokens.readToken(_challenge.id);
            if (payload === null) {
              return done(new Error('Challenge ID unavailable'));
            }
            if (!('time' in payload)) {
              return done(new Error('Payload / time unavailable'));
            }
            if (!('type' in payload) || payload.type !== 'challenge') {
              return done(new Error('Payload / type not equals challenge'));
            }
            if (api.internal_tests) {
              if ('session' in payload) {
                const obj = await mdb.getObject(
                  oneglobals('COLLECTION_SESSIONS'),
                  payload.session,
                );
                if (obj === null) {
                  return done(new Error('Mongo / session unavailable'));
                }
              }
              else {
                return done(new Error('Payload / session unavailable'));
              }
            }
            return done();
          });
      });
    });
  });

  describe('GET one challenge question', function () {
    context('with available challenge ID', function () {
      it('responds with question field', function (done) {
        api.endpoint
          .get(`${api.base_path}/challenge/${_challenge.id}`)
          .proxy(api.proxy)
          .expect(200)
          .expect('Content-Type', /application\/json/)
          .expect(/"question":".*"/, done);
      });
    });
  });

  describe('GET one challenge attempt', function () {
    context('with available challenge ID and available number', function () {
      before('extract number from db backend', async function extract_number() {
        if (api.is_internal_tests()) {
          const payload = await tokens.readToken(_challenge.id); // payload from encrypted token
          const obj = await mdb.getObject(
            oneglobals('COLLECTION_SESSIONS'),
            payload.session,
          ); // session from db
          const infos = {
            response: obj.captcha.challenge.response,
          };
          const stringJson = JSON.stringify(infos);
          const stringBuffer = Buffer.from(stringJson);
          _challenge.value = stringBuffer.toString('base64');
        }
      });

      it('responds you are human ;-) at first try', function (done) {
        if (api.is_internal_tests()) {
          api.endpoint
            .get(`${api.base_path}/challenge/${_challenge.id}/attempt`)
            .query({ value: _challenge.value })
            .proxy(api.proxy)
            .expect(200)
            .expect('Content-Type', /application\/json/)
            .expect(/"result":true/, done);
        }
        else {
          api.endpoint
            .get(`${api.base_path}/challenge/${_challenge.id}/attempt`)
            .query({ value: _challenge.value })
            .proxy(api.proxy)
            .expect(200)
            .expect('Content-Type', /application\/json/)
            .expect(/"result":(true|false)/, done);
        }
      });

      it('responds error at second try', function (done) {
        api.endpoint
          .get(`${api.base_path}/challenge/${_challenge.id}/attempt`)
          .query({ value: _challenge.value })
          .proxy(api.proxy)
          .expect(200)
          .expect('Content-Type', /application\/json/)
          .expect(/"result":false/, done);
      });
    });
  });

  describe('GET one challenge validation', function () {
    context('with available challenge ID', function () {
      before('create application user', async function create_user() {
        await utils.create_user(_application_user);
      });

      it('responds a challenge status', function (done) {
        api.endpoint
          .get(`${api.base_path}/challenge/${_challenge.id}/validation`)
          .proxy(api.proxy)
          .set('x-app-id', _application_user.appId)
          .set('x-api-key', _application_user.apiKey)
          .expect(200)
          .expect('Content-Type', /application\/json/)
          .expect(/"type":"quiz"/)
          .expect(/"success":true/)
          .expect(/"attempts":2/)
          .expect(/"available":false/)
          .expect(/"result":true/, done);
      });

      after('delete application user', async function delete_user() {
        await utils.delete_user(_application_user);
      });
    });
  });
});
