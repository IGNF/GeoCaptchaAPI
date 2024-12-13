import api from '../api.js';

import sinon from 'sinon';
import { expect } from 'chai';
import util from 'util';
import mongoose from 'mongoose';

import mdb from '../../src/backend/mdb-gw.js';
import mdbFixtures from '../fixtures/mdb_fixtures.js';
import onelogs from '../../src/utils/onelogs.js';
import oneglobals from '../../src/utils/oneglobals.js';

const _admin_user = {
  appId: 'admin-test',
  apiKey: 'aiuryaeoiruyaerioayzroiuazyeriouazye',
  role: 'admin',
};
const false_api_key = 'qsdfqsfazertzare';

const FALSE_TOKEN_1 =
  'eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..hPnCCdqYFn7rAZERTYUILQ.DUEi54e2NTKzJeOVxMeSOhJK88rWcNs-BaJEHqpnlVipMKhMQY460EemjrRhW17hY0dewiaF3lQ48MUxSFPom0LPSoJeB3K0nx8utAGNmgpsweCoKDrxDSZIg36H3odjUo6fjwnK41FabThsaT2J0A.tTQEQzGuclg9Z5EVO9KrX9Xm8rt_IC9SLG43M6lBxBA';

const _challenge = {};

describe('ADMIN / SESSION TEST SUITE', function () {
  context('GET sessions list', function () {
    let sandbox = null;
    let stubFindUser = null;
    let stubGetObjects = null;
    const firstObject = 2;
    const nbObjects = 2;

    before('stubbing', function () {
      sandbox = sinon.createSandbox();

      sandbox.stub(mongoose, 'connect').callsFake(async () => {
        return true;
      });

      // get cuser
      stubFindUser = sandbox.stub(mdb, 'findUserCredentials');
      stubFindUser
        .withArgs(_admin_user.appId, _admin_user.apiKey)
        .callsFake(async () => {
          onelogs.msg('debug', 'finduser / admin user');
          return 'admin';
        });
      stubFindUser
        .withArgs(_admin_user.appId, false_api_key)
        .callsFake(async () => {
          onelogs.msg('debug', 'finduser / fake api_key');
          return null;
        });

      // get sessions list
      stubGetObjects = sandbox.stub(mdb, 'findAll');
      stubGetObjects
        .withArgs(oneglobals('COLLECTION_SESSIONS'), firstObject, nbObjects)
        .callsFake(async (collection, first, nb) => {
          onelogs.msg('debug', `args: ${collection}, ${first}, ${nb}`);
          const resp = mdbFixtures.listOfSessions.slice(
            firstObject - 1,
            nbObjects + 1,
          );
          onelogs.msg('debug', `findAll stub : ${resp}`);
          return resp;
        });
    });

    it('with available parameters, it responds with listing', async function () {
      await api.endpoint
        .get(`${api.base_path}/admin/session`)
        .set('x-app-id', _admin_user.appId)
        .set('x-api-key', _admin_user.apiKey)
        .set('referer', 'http://127.0.0.1:3000/api/v1/')
        .query({ firstObject, nbObjects })
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"nbObjects":2/);

      expect(
        stubFindUser.withArgs(_admin_user.appId, _admin_user.apiKey).callCount,
      ).to.eql(1);

      expect(
        stubGetObjects.withArgs(
          oneglobals('COLLECTION_SESSIONS'),
          firstObject,
          nbObjects,
        ).callCount,
      ).to.eql(1);
    });

    it('with unavailable user, it responds with acees forbidden', async function () {
      await api.endpoint
        .get(`${api.base_path}/admin/session`)
        .set('x-app-id', _admin_user.appId)
        .set('x-api-key', false_api_key)
        .query({ firstObject, nbObjects })
        .expect(403)
        .expect('Content-Type', /application\/json/)
        .expect(/"msg":"access forbidden"/);

      expect(
        stubFindUser.withArgs(_admin_user.appId, false_api_key).callCount,
      ).to.eql(1);

      expect(
        stubGetObjects.withArgs(
          oneglobals('COLLECTION_SESSIONS'),
          firstObject,
          nbObjects,
        ).callCount,
      ).to.eql(0);
    });

    after('restore stubbed', function () {
      sandbox.restore();
    });
  });

  context('GET one challenge', function () {
    let sandbox = null;
    before('stubbing', function () {
      sandbox = sinon.createSandbox();

      // get kingpin challenge
      const stubGetRandomObjects = sandbox.stub(mdb, 'getRandomObjects');
      stubGetRandomObjects.callsFake(async () => {
        return [mdbFixtures.listOfDocuments[0]];
      });

      // create new session
      const stubCreateObject = sandbox.stub(mdb, 'createObject');
      stubCreateObject.callsFake(async () => {
        return mdbFixtures.oneKingpinSession;
      });
    });

    it('with type kingpin, it responds with challenge ID', async function () {
      const response = await api.endpoint
        .get(`${api.base_path}/challenge`)
        .query({ type: 'kingpin' })
        .set('referer', 'http://app.test')
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"challengeId":".*"/);

      _challenge.id = response.body.challengeId;
    });

    after('restore stubbed', function () {
      sandbox.restore();
    });
  });

  context('GET one session generated', function () {
    let sandbox = null;
    before('stubbing', function () {
      sandbox = sinon.createSandbox();

      // get cuser
      const stubFindUser = sandbox.stub(mdb, 'findUserCredentials');
      stubFindUser
        .withArgs(_admin_user.appId, _admin_user.apiKey)
        .callsFake(async () => {
          return 'admin';
        });

      // get session
      const stubGetObject = sandbox.stub(mdb, 'getObject');
      stubGetObject
        .withArgs('sessions', '5e1a0651741b255ddda996c4')
        .callsFake(async () => {
          return mdbFixtures.oneKingpinSession;
        });
    });

    it('with available parameters, it responds with success', async function () {
      const response = await api.endpoint
        .get(`${api.base_path}/admin/session`)
        .set('x-app-id', _admin_user.appId)
        .set('x-api-key', _admin_user.apiKey)
        .set('referer', 'http://app.test')
        .query({ challengeId: _challenge.id })
        .expect('Content-Type', /application\/json/)
        .expect(/"type":"kingpin"/)
        .expect(/"ip":".*"/)
        .expect(/"success":true/)
        .expect(/"attempts":2/)
        .expect(/"available":false/);

      onelogs.msg('debug', `response.body ==> ${util.inspect(response.body)}`);
    });

    it('with inexistant challenge ID, it should return a code HTTP 400', async function () {
      await api.endpoint
        .get(`${api.base_path}/admin/session`)
        .set('x-app-id', _admin_user.appId)
        .set('x-api-key', _admin_user.apiKey)
        .set('referer', 'http://app.test')
        .query({ challengeId: FALSE_TOKEN_1 })
        .expect(400)
        .expect('Content-Type', /application\/json/)
        .expect(/{"msg":".*"}/);
    });

    after('restore stubbed', function () {
      sandbox.restore();
    });
  });
});
