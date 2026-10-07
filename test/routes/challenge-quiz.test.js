import api from '../api.js';

import { Buffer } from 'buffer';
import sinon from 'sinon';

import oneglobals from '../../src/utils/oneglobals.js';
import tokens from '../../src/utils/tokens.js';
import mdb from '../../src/backend/mdb-gw.js';
import cusers from '../../src/backend/cusers.js';
import mdbFixtures from '../fixtures/mdb_fixtures.js';
import sessions from '../../src/captchas/sessions.js';

import onelogs from '../../src/utils/onelogs.js';

let _challenge = {};
let _session = { ...mdbFixtures.oneQuizSession };

const _application_user = {
  appId: 'app-test-captcha',
  apiKey: 'aiuryaeoiruyaerioayzroiuazyeriouazye',
  role: 'private',
  referer: ['app.net', 'app.com'],
};

function prepare_challenge(sandbox) {
  // create new session
  const stubCreateObject = sandbox.stub(mdb, 'createObject');
  stubCreateObject
    //.withArgs(oneglobals.get('COLLECTION_SESSIONS'), mdbFixtures.oneQuizSession)
    .callsFake(async () => {
      onelogs.msg('debug', { msg: 'fake createObject / 5e1a0651741b255ddda996c4' });
      return _session;
    });

  // get session
  const stubGetObject = sandbox.stub(mdb, 'getObject');
  stubGetObject.withArgs(oneglobals.get('COLLECTION_SESSIONS'), _session._id).callsFake(async () => {
    onelogs.msg('debug', { msg: 'fake getObject / 5e1a0651741b255ddda996c4' });
    return _session;
  });

  const stubPutObject = sandbox.stub(mdb, 'putObject');
  stubPutObject.withArgs(oneglobals.get('COLLECTION_SESSIONS'), _session).callsFake(async () => {
    onelogs.msg('debug', { msg: 'fake / putObject : 5e1a0651741b255ddda996c4' });
    return _session;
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
  onelogs.msg('debug', { _challenge });
  const payload = await tokens.readToken(_session.challengeId); // payload from encrypted token
  const obj = await mdb.getObject(oneglobals.get('COLLECTION_SESSIONS'), payload.session); // session from db

  const h = oneglobals.get('HONEYPOT');
  const infos = {
    response: obj.captcha.challenge.response,
    [h]: '',
  };
  const stringJson = JSON.stringify(infos);
  const stringBuffer = Buffer.from(stringJson);
  _challenge.value = stringBuffer.toString('base64');
}

describe('QUIZ CHALLENGE TEST SUITE', function () {
  context('GET one challenge', function () {
    let sandbox = null;

    before('stubbing', function () {
      sandbox = sinon.createSandbox();
      prepare_challenge(sandbox);
    });

    it('with type quiz, it responds with challenge ID', async function () {
      const response = await api.endpoint
        .get(`${api.base_path}/challenge`)
        .query({ type: 'quiz' })
        .set('referer', 'https://app.net')
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"challengeId":".*"/);

      _challenge.id = response.body.challengeId;
      const payload = await tokens.readToken(_challenge.id);
      if (payload === null) {
        throw new Error('Challenge ID unavailable');
      }
      if (!('time' in payload)) {
        throw new Error('Payload / time unavailable');
      }
      if (!('type' in payload) || payload.type !== 'challenge') {
        throw new Error('Payload / type not equals challenge');
      }
    });

    it('with available challenge ID, it responds with question field', async function () {
      await api.endpoint
        .get(`${api.base_path}/challenge/${_challenge.id}`)
        .set('referer', 'https://app.net')
        .expect(200)
        //.expect('Content-Type', /application\/json/)
        .expect('Content-Type', /application\/json/)
        .expect(/"question":".*"/);
    });

    it('with available challenge ID, no referer, it responds with code HTTP 400', async function () {
      await api.endpoint
        .get(`${api.base_path}/challenge/${_challenge.id}`)
        .expect(400)
        .expect('Content-Type', /application\/json/)
        .expect(/"msg":".*"/);
    });

    it('with available challenge ID, different referer, it responds with code HTTP 400', async function () {
      await api.endpoint
        .get(`${api.base_path}/challenge/${_challenge.id}`)
        .set('referer', 'https://fake-app.net')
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

    it('with available challenge ID and available number, it responds you are human ;-) at first try', async function () {
      await api.endpoint
        .get(`${api.base_path}/challenge/${_challenge.id}/attempt`)
        .set('referer', 'https://app.net')
        .query({ value: _challenge.value })
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"result":true/);
    });

    it('responds error at second try', async function () {
      await api.endpoint
        .get(`${api.base_path}/challenge/${_challenge.id}/attempt`)
        .set('referer', 'https://app.net')
        .query({ value: _challenge.value })
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"result":false/);
    });

    it('with available challenge ID and available number, no referer, it responds code HTTP 400', async function () {
      await api.endpoint
        .get(`${api.base_path}/challenge/${_challenge.id}/attempt`)
        .query({ value: _challenge.value })
        .expect(400)
        .expect('Content-Type', /application\/json/)
        .expect(/"msg":".*"/);
    });

    it('with available challenge ID and available number, differte referer, it responds code HTTP 400', async function () {
      await api.endpoint
        .get(`${api.base_path}/challenge/${_challenge.id}/attempt`)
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

  context('GET one challenge validation', function () {
    let sandbox = null;

    before('stubbing', async function () {
      sandbox = sinon.createSandbox();

      // auth cuser
      const stubValidateUserCredentials = sandbox.stub(cusers, 'validateCredentials');
      stubValidateUserCredentials.withArgs(_application_user.appId, _application_user.apiKey).callsFake(async () => {
        return 'private';
      });

      // get cuser profil
      const stubFindUser = sandbox.stub(cusers, 'find');
      stubFindUser.withArgs(_application_user.appId).callsFake(async () => {
        onelogs.msg('debug', { msg: 'calls fake cusers / find' });
        return _application_user;
      });

      // get session
      const stubGetObject = sandbox.stub(mdb, 'getObject');
      stubGetObject.withArgs('sessions', '5e1a0651741b255ddda996c4').callsFake(async () => {
        return _session;
      });

      const stubPutObject = sandbox.stub(mdb, 'putObject');
      stubPutObject.callsFake(async () => {
        onelogs.msg('debug', { msg: 'fake / putObject : 5e1a0651741b255ddda996c4' });
        return _session;
      });

      const stubBind = sandbox.stub(sessions, 'bind');
      stubBind.callsFake(async () => {
        onelogs.msg('debug', { msg: 'calls fake / bind session' });
        return _session;
      });
    });

    it('with available challenge ID, it responds a challenge status', async function () {
      await api.endpoint
        .get(`${api.base_path}/challenge/${_challenge.id}/validation`)
        .set('x-app-id', _application_user.appId)
        .set('x-api-key', _application_user.apiKey)
        .set('referer', 'https://app.net')
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"type":"quiz"/)
        .expect(/"success":true/)
        .expect(/"attempts":2/)
        .expect(/"available":false/)
        .expect(/"result":true/);
    });

    after('restore stubbed', function () {
      sandbox.restore();
    });
  });

  context('TEST different payloads in challenge attempts', function () {
    beforeEach(async function () {
      const challengeSandbox = sinon.createSandbox();
      _challenge = {};
      _session = { ...mdbFixtures.oneQuizSession };
      prepare_challenge(challengeSandbox);

      await api.endpoint
        .get(`${api.base_path}/challenge`)
        .query({ type: 'quiz' })
        .set('referer', 'https://app.net')
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"challengeId":".*"/);

      challengeSandbox.restore();
    });

    it('with available payload, it responds is human', async function () {
      const sandbox = sinon.createSandbox();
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

    it('with payload and no response, it responds not human', async function () {
      const sandbox = sinon.createSandbox();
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
      const sandbox = sinon.createSandbox();
      prepare_attempt(sandbox);

      const payload = await tokens.readToken(_session.challengeId); // payload from encrypted token
      const obj = await mdb.getObject(oneglobals.get('COLLECTION_SESSIONS'), payload.session); // session from db
      const infos = {
        response: obj.captcha.challenge.response,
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

    it('with payload and honeypot is not empty string, it responds not human', async function () {
      const sandbox = sinon.createSandbox();
      prepare_attempt(sandbox);

      const payload = await tokens.readToken(_session.challengeId); // payload from encrypted token
      const obj = await mdb.getObject(oneglobals.get('COLLECTION_SESSIONS'), payload.session); // session from db

      const h = oneglobals.get('HONEYPOT');
      const infos = {
        response: obj.captcha.challenge.response,
        [h]: 'not empty',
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
      const sandbox = sinon.createSandbox();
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

    it('with response in payload is emtpy string, it responds not human', async function () {
      const sandbox = sinon.createSandbox();
      prepare_attempt(sandbox);

      const h = oneglobals.get('HONEYPOT');
      const infos = {
        response: '',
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
