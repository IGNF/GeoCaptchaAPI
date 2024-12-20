import api from '../api.js';

import sinon from 'sinon';
import util from 'util';

import mdb from '../../src/backend/mdb-gw.js';
import mdbFixtures from '../fixtures/mdb_fixtures.js';
import onelogs from '../../src/utils/onelogs.js';

const _admin_user = {
  appId: 'admin-test',
  apiKey: 'aiuryaeoiruyaerioayzroiuazyeriouazye',
  role: 'admin',
};

const FALSE_TOKEN_1 =
  'eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..hPnCCdqYFn7rAZERTYUILQ.DUEi54e2NTKzJeOVxMeSOhJK88rWcNs-BaJEHqpnlVipMKhMQY460EemjrRhW17hY0dewiaF3lQ48MUxSFPom0LPSoJeB3K0nx8utAGNmgpsweCoKDrxDSZIg36H3odjUo6fjwnK41FabThsaT2J0A.tTQEQzGuclg9Z5EVO9KrX9Xm8rt_IC9SLG43M6lBxBA';

const _challenge = {};

describe('ADMIN / SESSION TEST SUITE', function () {
  context('GET one session', function () {
    let sandbox = null;
    before('stubbing', function () {
      if (api.is_backends_mocked()) {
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
      }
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
      if (api.is_backends_mocked()) {
        sandbox.restore();
      }
    });
  });

  context('GET one session generated', function () {
    let sandbox = null;
    before('stubbing', function () {
      if (api.is_backends_mocked()) {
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
      }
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

      /*if (isNaN(Date.parse(response.body.session.begin))) {
        throw new Error('begin : date unavailable');
      }*/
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
      if (api.is_backends_mocked()) {
        sandbox.restore();
      }
    });
  });
});
