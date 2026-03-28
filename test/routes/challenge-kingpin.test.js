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

let _challenge = {};
let _session = { ...mdbFixtures.oneKingpinSession };

const _application_user = {
  appId: 'app-test-kingpin',
  apiKey: 'aiuryaeoiruyaerioayzroiuazyeriouazye',
  role: 'private',
  referer: ['app.net', 'app.com'],
};

function prepare_challenge(sandbox) {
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
    return _session;
  });

  // get current session
  const stubGetObject = sandbox.stub(mdb, 'getObject');
  stubGetObject.withArgs(oneglobals.get('COLLECTION_SESSIONS'), _session._id).callsFake(async () => {
    onelogs.msg('debug', { msg: 'calls fake mdb / getObject' });
    return _session;
  });

  // update current session
  const stubPutObject = sandbox.stub(mdb, 'putObject');
  stubPutObject.withArgs(oneglobals.get('COLLECTION_SESSIONS'), _session).callsFake(async () => {
    onelogs.msg('debug', { msg: 'calls fake mdb / putObject' });
    return _session;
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
}

function prepare_attempt(sandbox) {
  // get session
  const stubGetObject = sandbox.stub(mdb, 'getObject');
  stubGetObject.withArgs(oneglobals.get('COLLECTION_SESSIONS'), '5e1a0651741b255ddda996c4').callsFake(async () => {
    return _session;
  });

  // update session
  const stubPutObject = sandbox.stub(mdb, 'putObject');
  stubPutObject.callsFake(async () => {
    return _session;
  });
}

async function prepare_payload() {
  const payload = await tokens.readToken(_session.challengeId); // payload from encrypted token
  const obj = await mdb.getObject(oneglobals.get('COLLECTION_SESSIONS'), payload.session); // session from db
  const h = oneglobals.get('HONEYPOT');
  const infos = {
    angle: obj.captcha.challenge.angle,
    [h]: '',
  };
  const stringJson = JSON.stringify(infos);
  const stringBuffer = Buffer.from(stringJson);
  _challenge.value = stringBuffer.toString('base64');
}

function prepare_validation(sandbox) {
  // auth cuser
  const stubValidateUserCredentials = sandbox.stub(cusers, 'validateCredentials');
  stubValidateUserCredentials.withArgs(_application_user.appId, _application_user.apiKey).callsFake(async () => {
    onelogs.msg('debug', { msg: 'calls fake mdb / validateUserCredentials' });
    return 'private';
  });

  // get cuser profile
  const stubFindUser = sandbox.stub(cusers, 'find');
  stubFindUser.withArgs(_application_user.appId).callsFake(async () => {
    onelogs.msg('debug', { msg: 'calls fake cusers / find' });
    return _application_user;
  });

  // get session
  const stubGetObject = sandbox.stub(mdb, 'getObject');
  stubGetObject.withArgs('sessions', '5e1a0651741b255ddda996c4').callsFake(async () => {
    onelogs.msg('debug', { msg: 'calls fake mdb / getObject with id 5e1a0651741b255ddda996c4' });
    return _session;
  });

  // update session with boolean visited
  const stubPutObject = sandbox.stub(mdb, 'putObject');
  stubPutObject.withArgs('sessions', _session).callsFake(async () => {
    onelogs.msg('debug', { msg: 'calls fake mdb / getObject with id 5e1a0651741b255ddda996c4' });
    return _session;
  });
}

describe('CHALLENGE / KINGPIN TEST SUITE', function () {
  context('GET one challenge', function () {
    let sandbox = null;

    before('stubbing', function () {
      sandbox = sinon.createSandbox();
      prepare_challenge(sandbox);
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

    it('with unavailable type, it returns a code HTTP 400', async function () {
      await api.endpoint
        .get(`${api.base_path}/challenge`)
        .set('referer', 'https://app.net')
        .query({ type: 'dddd' })
        .expect(400)
        .expect('Content-Type', /application\/json/)
        .expect(/{"msg":".*"}/);
    });

    it('with no type, it returns a code HTTP 400', async function () {
      await api.endpoint
        .get(`${api.base_path}/challenge`)
        .set('referer', 'https://app.net')
        .expect(400)
        .expect('Content-Type', /application\/json/)
        .expect(/{"msg":".*"}/);
    });

    it('with no referer, it returns a code HTTP 400', async function () {
      await api.endpoint
        .get(`${api.base_path}/challenge`)
        .query({ type: 'kingpin' })
        .expect(400)
        .expect('Content-Type', /application\/json/)
        .expect(/{"msg":".*"}/);
    });

    it('with available challenge ID, it responds with WebP sprite', async function () {
      const response = await api.endpoint
        .get(`${api.base_path}/challenge/${_session.challengeId}`)
        .set('referer', 'https://app.net')
        .expect(200)
        .expect('Content-Type', /image\/webp/);

      const buffer = response.body;
      const md = await sharp(buffer).metadata();
      onelogs.msg('debug', { msg: 'WebP metadata', ...md });
      onelogs.msg('debug', `search size : [${oneglobals.get('KINGPIN_WIDTH')},${oneglobals.get('KINGPIN_HEIGHT')}]`);
      if (md.width !== oneglobals.get('KINGPIN_WIDTH') || md.height !== oneglobals.get('KINGPIN_HEIGHT')) {
        throw new Error('Image available but not well sized');
      }
    });

    it('with available challenge ID, no referer, it responds code HTTP 400', async function () {
      await api.endpoint
        .get(`${api.base_path}/challenge/${_session.challengeId}`)
        .expect(400)
        .expect('Content-Type', /application\/json/)
        .expect(/{"msg":".*"}/);
    });

    it('with available challenge ID, different referer, it responds code HTTP 400', async function () {
      await api.endpoint
        .get(`${api.base_path}/challenge/${_session.challengeId}`)
        .set('referer', 'https://fake-app.net')
        .expect(400)
        .expect('Content-Type', /application\/json/)
        .expect(/{"msg":".*"}/);
    });

    it('with unavailable challenge ID, it responds with error message', async function () {
      const badToken =
        'eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..bPpIgZOdVEBCfAOzYByI4g.3ptAlCr9aRwUbTRgXljqXkQk4nFQZa_zDV68MVe1XnPgBTszk0JMrl8z18iORdIKur683M6Vn2fPe_jgOWk2ng.8mDVgphTL-945HU4--RqKfR_-UMni65U3FnZ5q7Khgo';
      await api.endpoint
        .get(`${api.base_path}/challenge/${badToken}`)
        .set('referer', 'https://app.net')
        .expect(400)
        .expect('Content-Type', /application\/json/)
        .expect(/"msg":".*"/);
    });

    it('with generated A256CBC-HS512 string used for challenge ID, responds with error message', async function () {
      await api.endpoint
        .get(`${api.base_path}/challenge/${FALSE_TOKEN_1}`)
        .set('referer', 'https://app.net')
        .expect(400)
        .expect('Content-Type', /application\/json/)
        .expect(/"msg":".*"/);
    });

    it('with string used for challenge ID, it responds with error message', async function () {
      await api.endpoint
        .get(`${api.base_path}/challenge/${FALSE_TOKEN_2}`)
        .set('referer', 'https://app.net')
        .expect(400)
        .expect('Content-Type', /application\/json/)
        .expect(/"msg":".*"/);
    });

    it('with bad dignature JWT used for challenge ID, it responds with error message', async function () {
      await api.endpoint
        .get(`${api.base_path}/challenge/${FALSE_TOKEN_3}`)
        .set('referer', 'https://app.net')
        .expect(400)
        .expect('Content-Type', /application\/json/)
        .expect(/"msg":".*"/);
    });

    after('restore stubbed', function () {
      sandbox.restore();
    });
  });

  context('GET one challenge attempt', function () {
    let sandbox = null;

    before('stubbing', async function () {
      sandbox = sinon.createSandbox();
      prepare_attempt(sandbox);
      await prepare_payload();
    });

    it('with available challenge ID and available angle, it responds is human ;-) at first try', async function () {
      await api.endpoint
        .get(`${api.base_path}/challenge/${_session.challengeId}/attempt`)
        .set('referer', 'https://app.net')
        .query({ value: _challenge.value })
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"result":true/);
    });

    it('with available challenge ID and available angle, it responds not human at second try', async function () {
      await api.endpoint
        .get(`${api.base_path}/challenge/${_session.challengeId}/attempt`)
        .query({ value: _challenge.value })
        .set('referer', 'https://app.net')
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"result":false/)
        .expect(/"msg":"too much attempts"/);
    });

    it('with available challenge ID and available angle, no referer, it responds code HTTP 400', async function () {
      await api.endpoint
        .get(`${api.base_path}/challenge/${_session.challengeId}/attempt`)
        .query({ value: _challenge.value })
        .expect(400)
        .expect('Content-Type', /application\/json/)
        .expect(/"msg":".*"/);
    });

    it('with available challenge ID and available angle, different referer, it responds code HTTP 400', async function () {
      await api.endpoint
        .get(`${api.base_path}/challenge/${_session.challengeId}/attempt`)
        .query({ value: _challenge.value })
        .set('referer', 'https://fake-app.net')
        .expect(400)
        .expect('Content-Type', /application\/json/)
        .expect(/"msg":".*"/);
    });

    after('restore stubbed', function () {
      sandbox.restore();
    });
  });

  context('TEST IP source on /challenge/{id}/attempt', function () {
    let sandbox = null;

    before('stubbing', async function () {
      sandbox = sinon.createSandbox();

      // get session
      const stubGetObject = sandbox.stub(mdb, 'getObject');
      stubGetObject.withArgs(oneglobals.get('COLLECTION_SESSIONS'), '5e1a0651741b255ddda996c4').callsFake(async () => {
        return mdbFixtures.oneKingpinSessionWithBadIP;
      });

      // update session
      const stubPutObject = sandbox.stub(mdb, 'putObject');
      stubPutObject.callsFake(async () => {
        return _session;
      });

      const payload = await tokens.readToken(_session.challengeId); // payload from encrypted token
      const obj = await mdb.getObject(oneglobals.get('COLLECTION_SESSIONS'), payload.session); // session from db
      const h = oneglobals.get('HONEYPOT');
      const infos = {
        angle: obj.captcha.challenge.angle,
        [h]: '',
      };
      const stringJson = JSON.stringify(infos);
      const stringBuffer = Buffer.from(stringJson);
      _challenge.value = stringBuffer.toString('base64');
    });

    it('with available challenge ID and available angle, different IP, it responds code HTTP 400', async function () {
      await api.endpoint
        .get(`${api.base_path}/challenge/${_session.challengeId}/attempt`)
        .set('referer', 'https://app.net')
        .query({ value: _challenge.value })
        .expect(400)
        .expect('Content-Type', /application\/json/)
        .expect(/"msg":".*"/);
    });

    after('restore stubbed', function () {
      sandbox.restore();
    });
  });

  context('GET one challenge validation', function () {
    let sandbox = null;

    before('init stubs', function () {
      sandbox = sinon.createSandbox();
      prepare_validation(sandbox);
    });

    it('with available challenge ID, it responds a challenge status', async function () {
      await api.endpoint
        .get(`${api.base_path}/challenge/${_session.challengeId}/validation`)
        .set('x-app-id', _application_user.appId)
        .set('x-api-key', _application_user.apiKey)
        .set('referer', 'https://app.net')
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"type":"kingpin"/)
        .expect(/"success":true/)
        .expect(/"attempts":2/)
        .expect(/"result":true/)
        .expect(/"available":false/);
    });

    after('restore stubbed', function () {
      sandbox.restore();
    });
  });

  context('TEST different payloads in challenge attempts', function () {
    let sandbox = null;

    it('with available payload, it responds is human', async function () {
      let challengeSandbox = null;
      challengeSandbox = sinon.createSandbox();
      _challenge = {};
      _session = { ...mdbFixtures.oneKingpinSession };
      prepare_challenge(challengeSandbox);

      await api.endpoint
        .get(`${api.base_path}/challenge`)
        .set('referer', 'https://app.net')
        .query({ type: 'kingpin' })
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"challengeId":".*"/);

      challengeSandbox.restore();

      sandbox = sinon.createSandbox();
      prepare_attempt(sandbox);
      await prepare_payload();

      await api.endpoint
        .get(`${api.base_path}/challenge/${_session.challengeId}/attempt`)
        .set('referer', 'https://app.net')
        .query({ value: _challenge.value })
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"result":true/);
      sandbox.restore();
    });

    it('with payload and no angle, it responds not human', async function () {
      let challengeSandbox = null;
      challengeSandbox = sinon.createSandbox();
      _challenge = {};
      _session = { ...mdbFixtures.oneKingpinSession };
      prepare_challenge(challengeSandbox);

      await api.endpoint
        .get(`${api.base_path}/challenge`)
        .set('referer', 'https://app.net')
        .query({ type: 'kingpin' })
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"challengeId":".*"/);

      challengeSandbox.restore();

      sandbox = sinon.createSandbox();
      prepare_attempt(sandbox);

      const h = oneglobals.get('HONEYPOT');
      const infos = {
        [h]: '',
      };
      const stringJson = JSON.stringify(infos);
      const stringBuffer = Buffer.from(stringJson);
      _challenge.value = stringBuffer.toString('base64');

      await api.endpoint
        .get(`${api.base_path}/challenge/${_session.challengeId}/attempt`)
        .set('referer', 'https://app.net')
        .query({ value: _challenge.value })
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"result":false/)
        .expect(/"msg":"not human"/);

      sandbox.restore();
    });

    it('with payload and no honeypot, it responds not human', async function () {
      let challengeSandbox = null;
      challengeSandbox = sinon.createSandbox();
      _challenge = {};
      _session = { ...mdbFixtures.oneKingpinSession };
      prepare_challenge(challengeSandbox);

      await api.endpoint
        .get(`${api.base_path}/challenge`)
        .set('referer', 'https://app.net')
        .query({ type: 'kingpin' })
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"challengeId":".*"/);

      challengeSandbox.restore();

      sandbox = sinon.createSandbox();
      prepare_attempt(sandbox);

      const payload = await tokens.readToken(_session.challengeId); // payload from encrypted token
      const obj = await mdb.getObject(oneglobals.get('COLLECTION_SESSIONS'), payload.session); // session from db
      const infos = {
        angle: obj.captcha.challenge.angle,
      };
      const stringJson = JSON.stringify(infos);
      const stringBuffer = Buffer.from(stringJson);
      _challenge.value = stringBuffer.toString('base64');

      await api.endpoint
        .get(`${api.base_path}/challenge/${_session.challengeId}/attempt`)
        .set('referer', 'https://app.net')
        .query({ value: _challenge.value })
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"result":false/)
        .expect(/"msg":"not human"/);

      sandbox.restore();
    });

    it('with angle in payload is string, it responds not human', async function () {
      let challengeSandbox = null;
      challengeSandbox = sinon.createSandbox();
      _challenge = {};
      _session = { ...mdbFixtures.oneKingpinSession };
      prepare_challenge(challengeSandbox);

      await api.endpoint
        .get(`${api.base_path}/challenge`)
        .set('referer', 'https://app.net')
        .query({ type: 'kingpin' })
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"challengeId":".*"/);

      challengeSandbox.restore();

      sandbox = sinon.createSandbox();
      prepare_attempt(sandbox);

      const h = oneglobals.get('HONEYPOT');
      const infos = {
        angle: 'je ne suis pas un entier',
        [h]: '',
      };
      const stringJson = JSON.stringify(infos);
      const stringBuffer = Buffer.from(stringJson);
      _challenge.value = stringBuffer.toString('base64');

      await api.endpoint
        .get(`${api.base_path}/challenge/${_session.challengeId}/attempt`)
        .set('referer', 'https://app.net')
        .query({ value: _challenge.value })
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"result":false/)
        .expect(/"msg":"not human"/);

      sandbox.restore();
    });

    it('with angle in payload is emtpy string, it responds not human', async function () {
      let challengeSandbox = null;
      challengeSandbox = sinon.createSandbox();
      _challenge = {};
      _session = { ...mdbFixtures.oneKingpinSession };
      prepare_challenge(challengeSandbox);

      await api.endpoint
        .get(`${api.base_path}/challenge`)
        .set('referer', 'https://app.net')
        .query({ type: 'kingpin' })
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"challengeId":".*"/);

      challengeSandbox.restore();

      sandbox = sinon.createSandbox();
      prepare_attempt(sandbox);

      const h = oneglobals.get('HONEYPOT');
      const infos = {
        angle: '',
        [h]: '',
      };
      const stringJson = JSON.stringify(infos);
      const stringBuffer = Buffer.from(stringJson);
      _challenge.value = stringBuffer.toString('base64');

      await api.endpoint
        .get(`${api.base_path}/challenge/${_session.challengeId}/attempt`)
        .set('referer', 'https://app.net')
        .query({ value: _challenge.value })
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"result":false/)
        .expect(/"msg":"not human"/);

      sandbox.restore();
    });
  });
});
