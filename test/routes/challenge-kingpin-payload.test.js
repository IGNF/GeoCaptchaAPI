import api from '../api.js';

import { Buffer } from 'node:buffer';
import sharp from 'sharp';
import { readFileSync } from 'node:fs';
import sinon from 'sinon';

import mdb from '../../src/backend/mdb-gw.js';
import cusers from '../../src/backend/cusers.js';
import s3gw from '../../src/backend/s3-gw.js';
import oneglobals from '../../src/utils/oneglobals.js';
import onelogs from '../../src/utils/onelogs.js';
import tokens from '../../src/utils/tokens.js';
import mdbFixtures from '../fixtures/mdb_fixtures.js';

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
  referer: ['app.net', 'app.com'],
};

describe('CHALLENGE / KINGPIN TEST SUITE', function () {
  context('GET one challenge', function () {
    let sandbox = null;

    before('stubbing', function () {
      sandbox = sinon.createSandbox();

      // get kingpin challenge
      const stubGetRandomObjects = sandbox.stub(mdb, 'getRandomObjects');
      stubGetRandomObjects.withArgs(oneglobals.get('COLLECTION_KINGPINS'), 1).callsFake(async () => {
        onelogs.msg('debug', { msg: 'calls fake mdb / getRandomObjects with kingpins, 1' });
        return [mdbFixtures.listOfDocuments[0]];
      });

      // create new session
      const stubCreateObject = sandbox.stub(mdb, 'createObject');
      stubCreateObject.callsFake(async () => {
        onelogs.msg('debug', { msg: 'calls fake mdb / createObject' });
        return mdbFixtures.oneKingpinSession;
      });

      // get current session
      const stubGetObject = sandbox.stub(mdb, 'getObject');
      stubGetObject
        .withArgs(oneglobals.get('COLLECTION_SESSIONS'), mdbFixtures.oneKingpinSession._id)
        .callsFake(async () => {
          onelogs.msg('debug', { msg: 'calls fake mdb / getObject' });
          return mdbFixtures.oneKingpinSession;
        });

      // update current session
      const stubPutObject = sandbox.stub(mdb, 'putObject');
      stubPutObject
        .withArgs(oneglobals.get('COLLECTION_SESSIONS'), mdbFixtures.oneKingpinSession)
        .callsFake(async () => {
          onelogs.msg('debug', { msg: 'calls fake mdb / putObject' });
          return mdbFixtures.oneKingpinSession;
        });

      // get images
      const stubGetImage = sandbox.stub(s3gw, 'getObject');
      stubGetImage.withArgs(mdbFixtures.listOfDocuments[0].frontendId).callsFake(async () => {
        onelogs.msg('debug', { msg: 'calls fake s3gw / getObject with args listOfDocuments[0].frontendId' });
        return readFileSync(`./test/fixtures/${mdbFixtures.listOfDocuments[0].frontendId}`);
      });

      stubGetImage.withArgs(mdbFixtures.listOfDocuments[0].backendId).callsFake(async () => {
        onelogs.msg('debug', { msg: 'calls fake s3gw / getObject with args listOfDocuments[0].backendId' });
        return readFileSync(`./test/fixtures/${mdbFixtures.listOfDocuments[0].backendId}`);
      });
    });

    it('with type kingpin, responds with challenge ID', async function () {
      await api.endpoint
        .get(`${api.base_path}/challenge`)
        .set('referer', 'https://app.net')
        .query({ type: 'kingpin' })
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"challengeId":".*"/);
    });

    after('restore stubbed', function () {
      sandbox.restore();
    });
  });

  context('GET one challenge attempt', function () {
    let sandbox = null;

    before('stubbing', async function () {
      sandbox = sinon.createSandbox();

      // get session
      const stubGetObject = sandbox.stub(mdb, 'getObject');
      stubGetObject.withArgs(oneglobals.get('COLLECTION_SESSIONS'), '5e1a0651741b255ddda996c4').callsFake(async () => {
        return mdbFixtures.oneKingpinSession;
      });

      // update session
      const stubPutObject = sandbox.stub(mdb, 'putObject');
      stubPutObject.callsFake(async () => {
        return mdbFixtures.oneKingpinSession;
      });

      const payload = await tokens.readToken(mdbFixtures.oneKingpinSession.challengeId); // payload from encrypted token
      const obj = await mdb.getObject(oneglobals.get('COLLECTION_SESSIONS'), payload.session); // session from db
      const h = oneglobals.get('HONEYPOT');
      const infos = {
        //angle: obj.captcha.challenge.angle,
        [h]: '',
      };
      const stringJson = JSON.stringify(infos);
      const stringBuffer = Buffer.from(stringJson);
      _challenge.value = stringBuffer.toString('base64');
    });

    it('with available challenge ID and no angle, it responds HTTP 200 and msg not human ', async function () {
      await api.endpoint
        .get(`${api.base_path}/challenge/${mdbFixtures.oneKingpinSession.challengeId}/attempt`)
        .set('referer', 'https://app.net')
        .query({ value: _challenge.value })
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"result":false/)
        .expect(/"msg":"not human"/);
    });

    after('restore stubbed', function () {
      sandbox.restore();
    });
  });
});
