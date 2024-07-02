import api from './api.js';

import { Buffer } from 'node:buffer';
import Jimp from 'jimp';
import util from 'util';

import onelogs from '../src/utils/onelogs.js';
import tokens from '../src/utils/tokens.js';
import mdb from '../src/backend/mdb-gw.js';

const SPRITE_WIDTH = 300;
const SPRITE_HEIGHT = 400;
const FALSE_TOKEN =
  'eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..hPnCCdqYFn7rAZERTYUILQ.DUEi54e2NTKzJeOVxMeSOhJK88rWcNs-BaJEHqpnlVipMKhMQY460EemjrRhW17hY0dewiaF3lQ48MUxSFPom0LPSoJeB3K0nx8utAGNmgpsweCoKDrxDSZIg36H3odjUo6fjwnK41FabThsaT2J0A.tTQEQzGuclg9Z5EVO9KrX9Xm8rt_IC9SLG43M6lBxBA';

//onelogs.setLogLevel('debug');

const _challenge = {};

describe('KINGPIN CHALLENGE TEST SUITE', function () {
  describe('GET one challenge', function () {
    context('with type kingpin', function () {
      it('responds with challenge ID', function (done) {
        api.endpoint
          .get('/challenge')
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
            /*if ('session' in payload) {
              const obj = await mdb.getObject('sessions', payload.session);
              if (obj === null) {
                return done(new Error('Mongo / session unavailable'));
              }
            }
            else {
              return done(new Error('Payload / session unavailable'));
            }*/

            return done();
          });
      });
    });

    context('with type not kingpin', function () {
      it('should return a code HTTP 403', function (done) {
        api.endpoint
          .get('/challenge')
          .query({ type: 'dddd' })
          .proxy(api.proxy)
          .expect(403, done);
        //.expect('Content-Type', /application\/json/)
        //.expect(/{"msg":".*"}/, done);
      });
    });

    context('with no type', function () {
      it('should return a code HTTP 403', function (done) {
        api.endpoint
          .get('/challenge')
          .proxy(api.proxy)
          .expect(403, done);
        //  .expect('Content-Type', /application\/json/)
        //  .expect(/{"msg":".*"}/, done);
      });
    });
  });

  describe('GET one challenge sprite', function () {
    context('with available challenge ID', function () {
      it('responds with PNG sprite', function (done) {
        api.endpoint
          .get(`/challenge/${_challenge.id}`)
          .proxy(api.proxy)
          .expect(200)
          .expect('Content-Type', /image\/png/)
          .end(async (err, response) => {
            if (err) return done(err);

            const buffer = response.body;
            let extractedImage = null;
            try {
              extractedImage = await Jimp.read(buffer);
            }
            catch (error) {
              return done(error);
            }
            if (
              extractedImage.getWidth() !== SPRITE_WIDTH ||
              extractedImage.getHeight() !== SPRITE_HEIGHT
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
          .get(`/challenge/${_challenge.badId}`)
          .proxy(api.proxy)
          .expect(401)
          .expect('Content-Type', /application\/json/)
          .expect(/"msg":".*"/, done);
      });
    });

    context('with string used for challenge ID', function () {
      it('responds with error message', function (done) {
        api.endpoint
          .get(`/challenge/${FALSE_TOKEN}`)
          .proxy(api.proxy)
          .expect(401)
          .expect('Content-Type', /application\/json/)
          .expect(/"msg":".*"/, done);
      });
    });
  });

  describe('GET one challenge attempt', function () {
    context('with available challenge ID and available angle', function () {
      /*before('extract angle from db backend', async function extract_angle() {
        const payload = await tokens.readToken(_challenge.id); // payload from encrypted token
        const obj = await mdb.getObject('sessions', payload.session); // session from db
        const infos = {
          angle: obj.captcha.challenge.angle,
        };
        const stringJson = JSON.stringify(infos);
        const stringBuffer = Buffer.from(stringJson);
        _challenge.value = stringBuffer.toString('base64');
      });*/
      /*it('responds you are human ;-) at first try', function (done) {
        api.endpoint
          .get(`/challenge/${_challenge.id}/attempt`)
          .query({ value: _challenge.value })
          .proxy(api.proxy)
          .expect(200)
          .expect('Content-Type', /application\/json/)
          .expect(/"result":true/, done);
      });
      it('responds error at second try', function (done) {
        api.endpoint
          .get(`/challenge/${_challenge.id}/attempt`)
          .query({ value: _challenge.value })
          .proxy(api.proxy)
          .expect(405)
          .expect('Content-Type', /application\/json/)
          .expect(/"msg":".*"/, done);
      });*/
      it('responds with 403 (KO)', function (done) {
        api.endpoint
          .get(`challenge/${_challenge.id}/attempt`)
          .query({ value: 0 })
          .proxy(api.proxy)
          .expect(403, done);
        //  .expect('Content-Type', /application\/json/)
        //  .expect(/"result":true/, done);
      });
    });
  });
});
