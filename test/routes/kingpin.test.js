import api from '../api.js';

import { Buffer } from 'node:buffer';
import utils from '../utils.js';
import sharp from 'sharp';

import sinon from 'sinon';

import mongoose from 'mongoose';
import * as Minio from 'minio';

import mdb from '../../src/backend/mdb-gw.js';
import oneglobals from '../../src/utils/oneglobals.js';
import tokens from '../../src/utils/tokens.js';
import mdbFixtures from '../fixtures/mdb_fixtures.js';

import onelogs from '../src/utils/onelogs.js';
onelogs.setLogLevel('debug');

const FALSE_TOKEN_1 =
  'eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..hPnCCdqYFn7rAZERTYUILQ.DUEi54e2NTKzJeOVxMeSOhJK88rWcNs-BaJEHqpnlVipMKhMQY460EemjrRhW17hY0dewiaF3lQ48MUxSFPom0LPSoJeB3K0nx8utAGNmgpsweCoKDrxDSZIg36H3odjUo6fjwnK41FabThsaT2J0A.tTQEQzGuclg9Z5EVO9KrX9Xm8rt_IC9SLG43M6lBxBA';
const FALSE_TOKEN_2 = 'abcde';
const FALSE_TOKEN_3 =
  'eyJhbGciOiJkaXIiLCJlbabcdeJBMjU2Q0JDLUhTNTEyIn0..hPnCCdqYFn7rAZERTYUILQ.DUEi54e2NTKzJeOVxMeSOhJK88rWcNs-BaJEHqpnlVipMKhMQY460EemjrRhW17hY0dewiaF3lQ48MUxSFPom0LPSoJeB3K0nx8utAGNmgpsweCoKDrxDSZIg36H3odjUo6fjwnK41FabThsaT2J0A.tTQEQzGuclg9Z5EVO9KrX9Xm8rt_IC9SLG43M6lBxBA';

const _challenge = {};

const _application_user = {
  appId: 'app-test-kingpin',
  apiKey: 'aiuryaeoiruyaerioayzroiuazyeriouazye',
  role: 'private',
};

const _one_filename = './test/fixtures/test.png';
const _one_id = 'test-base.png';
const _one_kingpin = {
  name: 'one test',
  tileCoord: {
    x: 66857,
    y: 44689,
  },
  tileMatrix: 17,
  backendId: '570-02000-backend.png',
  frontendId: '570-02000-frontend.png',
};

describe('KINGPIN CHALLENGE TEST SUITE', function () {
  context('GET one challenge', function () {
    let sandbox = null;
    before('generate one captcha', async function create_captcha() {
      if (api.is_backends_mocked()) {
        sandbox = sinon.createSandbox();
        sandbox.stub(mongoose, 'connect').callsFake(async () => {
          return true;
        });
        // getrandomobject kingpins stub :
        const stubAggregate = sandbox.stub(mongoose.Model, 'aggregate');
        stubAggregate
          .withArgs([{ $sample: { size: 1 } }])
          .callsFake(async () => {
            return mdbFixtures.listOfDocuments[0];
          });
        // getobject sessions stub :
        const stubFindById = sandbox.stub(mongoose.Model, 'findById');
        stubFindById
          .withArgs('5e1a0651741b255ddda996c4')
          .callsFake(async () => {
            return session;
          });
      }
    });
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
            if (api.is_internal_tests()) {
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

    /*context('with unavailable type', function () {
      it('should return a code HTTP 400', function (done) {
        api.endpoint
          .get(`${api.base_path}/challenge`)
          .query({ type: 'dddd' })
          .proxy(api.proxy)
          .expect(400)
          .expect('Content-Type', /application\/json/)
          .expect(/{"msg":".*"}/, done);
      });
    });*/

    /*context('with no type', function () {
      it('should return a code HTTP 400', function (done) {
        api.endpoint
          .get(`${api.base_path}/challenge`)
          .proxy(api.proxy)
          .expect(400)
          .expect('Content-Type', /application\/json/)
          .expect(/{"msg":".*"}/, done);
      });
    });*/
  });

  /*describe('GET one challenge sprite', function () {
    context('with available challenge ID', function () {
      it('responds with PNG sprite', function (done) {
        api.endpoint
          .get(`${api.base_path}/challenge/${_challenge.id}`)
          .proxy(api.proxy)
          .expect(200)
          .expect('Content-Type', /image\/png/)
          .end(async (err, response) => {
            if (err) return done(err);

            const buffer = response.body;
            let md = null;
            try {
              md = await sharp(buffer).metadata();
            }
            catch (error) {
              return done(error);
            }
            if (
              md.width !== oneglobals('KINGPIN_CHALL_WIDTH') ||
              md.height !== 2 * oneglobals('KINGPIN_CHALL_HEIGHT')
            ) {
              return done(new Error('Image available but not well sized'));
            }

            return done();
          });
      });
    });

    context('with unavailable challenge ID', function () {
      before('generate false token for testing', async function false_token() {
        const payload = {
          type: 'challenge',
        };
        _challenge.badId = await tokens.generateToken(payload, '1m');
      });
      it('responds with error message', function (done) {
        api.endpoint
          .get(`${api.base_path}/challenge/${_challenge.badId}`)
          .proxy(api.proxy)
          .expect(401)
          .expect('Content-Type', /application\/json/)
          .expect(/"msg":".*"/, done);
      });
    });

    context(
      'with generated A256CBC-HS512 string used for challenge ID',
      function () {
        it('responds with error message', function (done) {
          api.endpoint
            .get(`${api.base_path}/challenge/${FALSE_TOKEN_1}`)
            .proxy(api.proxy)
            .expect(401)
            .expect('Content-Type', /application\/json/)
            .expect(/"msg":".*"/, done);
        });
      },
    );

    context('with string used for challenge ID', function () {
      it('responds with error message', function (done) {
        api.endpoint
          .get(`${api.base_path}/challenge/${FALSE_TOKEN_2}`)
          .proxy(api.proxy)
          .expect(401)
          .expect('Content-Type', /application\/json/)
          .expect(/"msg":".*"/, done);
      });
    });

    context('with bad dignature JWT used for challenge ID', function () {
      it('responds with error message', function (done) {
        api.endpoint
          .get(`${api.base_path}/challenge/${FALSE_TOKEN_3}`)
          .proxy(api.proxy)
          .expect(401)
          .expect('Content-Type', /application\/json/)
          .expect(/"msg":".*"/, done);
      });
    });
  });

  describe('GET one challenge attempt', function () {
    context('with available challenge ID and available angle', function () {
      before('extract angle from db backend', async function extract_angle() {
        if (api.is_internal_tests()) {
          const payload = await tokens.readToken(_challenge.id); // payload from encrypted token
          const obj = await mdb.getObject(
            oneglobals('COLLECTION_SESSIONS'),
            payload.session,
          ); // session from db
          const infos = {
            angle: obj.captcha.challenge.angle,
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

      it('responds not human at second try', function (done) {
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
        if (api.is_internal_tests()) {
          api.endpoint
            .get(`${api.base_path}/challenge/${_challenge.id}/validation`)
            .proxy(api.proxy)
            .set('x-app-id', _application_user.appId)
            .set('x-api-key', _application_user.apiKey)
            .expect(200)
            .expect('Content-Type', /application\/json/)
            .expect(/"type":"kingpin"/)
            .expect(/"success":true/)
            .expect(/"attempts":2/)
            .expect(/"result":true/)
            .expect(/"available":false/, done);
        }
        else {
          api.endpoint
            .get(`${api.base_path}/challenge/${_challenge.id}/validation`)
            .proxy(api.proxy)
            .set('x-app-id', _application_user.appId)
            .set('x-api-key', _application_user.apiKey)
            .expect(200)
            .expect('Content-Type', /application\/json/)
            .expect(/"type":"kingpin"/)
            //.expect(/"success":true/)
            .expect(/"attempts":2/)
            .expect(/"result":true/)
            .expect(/"available":false/, done);
        }
      });

      after('delete application user', async function delete_user() {
        await utils.delete_user(_application_user);
      });
    });
  });*/
});
