import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { readFileSync } from 'node:fs';
import sinon from 'sinon';

import api from '../api.js';

import mdb from '../../src/backend/mdb-gw.js';
import cusers from '../../src/backend/cusers.js';
import s3gw from '../../src/backend/s3-gw.js';
import sessions from '../../src/captchas/sessions.js';
import oneglobals from '../../src/utils/oneglobals.js';
import mdbFixtures from '../fixtures/mdb_fixtures.js';
import tokens from '../../src/utils/tokens.js';

// id encoded in the challengeId of mdbFictures.oneKingpinSession
const SESSION_ID = '5e1a0651741b255ddda996c4';
let TOKEN = null;

const APPS = {
  'app-validation-1': { apiKey: 'key1'.repeat(9), referer: ['app.net', 'app.com'] },
  'app-validation-2': { apiKey: 'key2'.repeat(9), referer: ['app.net'] },
  'app-other': { apiKey: 'key3'.repeat(9), referer: ['other.net'] },
};
const [APP1, APP2, APP_OTHER] = Object.keys(APPS);

const validate = (appId, apiKey) => {
  const req = api.endpoint.get(`${api.base_path}/challenge/${TOKEN}/validation`);
  if (appId) req.set('x-app-id', appId);
  if (apiKey) req.set('x-api-key', apiKey);
  return req;
};

const attemptValue = (session) => {
  const payload = {
    angle: session.captcha.challenge.angle,
    [oneglobals.get('HONEYPOT')]: '',
  };

  return Buffer.from(JSON.stringify(payload)).toString('base64');
};

describe('CHALLENGE / OWNERSHIP AND OPTIONAL REFER TEST SUITE', function () {
  before('generate a valid challenge token', async function () {
    TOKEN = await tokens.generateToken(
      { time: new Date().toISOString(), type: 'challenge', session: SESSION_ID },
      '1h',
    );
  });

  context('VALIDATION: application ownership', function () {
    let sandbox = null;
    let session = null;
    let bindStub = null;

    beforeEach(function () {
      sandbox = sinon.createSandbox();
      session = {
        ...mdbFixtures.oneKingpinSession,
        success: true,
        attempts: 1,
        available: false,
        referer: 'app.net',
        appId: null,
      };

      sandbox.stub(mdb, 'getObject').resolves(session);
      sandbox.stub(mdb, 'putObject').resolves(session);
      sandbox
        .stub(cusers, 'validateCredentials')
        .callsFake(async (id, key) => (APPS[id]?.apiKey === key ? 'private' : null));
      sandbox.stub(cusers, 'find').callsFake(async (id) => (APPS[id] ? { appId: id, ...APPS[id] } : null));

      // in-memory version of the "first validator wins" rule
      bindStub = sandbox.stub(sessions, 'bind').callsFake(async (id, appId) => {
        if (session.appId && session.appId !== appId) return null;
        session.appId = appId;
        return session;
      });
    });

    afterEach(function () {
      sandbox.restore();
    });

    it('the first validating application becomes the owner of the session', async function () {
      await validate(APP1, APPS[APP1].apiKey)
        .expect(200)
        .expect(/"result":true/)
        .expect(/"success":true/);

      assert.ok(bindStub.calledOnceWithExactly(SESSION_ID, APP1));
      assert.equal(session.appId, APP1);
    });

    it('the validation response includes the owner, on the very first call', async function () {
      const res = await validate(APP1, APPS[APP1].apiKey).expect(200);
      assert.equal(res.body.msg.appId, APP1);
    });

    it('read exposes appId, and null when the session has none', async function () {
      const doc = { ...mdbFixtures.oneKingpinSession, appId: 'app-validation-1' };
      mdb.getObject.resolves(doc);
      mdb.putObject.resolves(doc);
      assert.equal((await sessions.read(SESSION_ID)).appId, 'app-validation-1');

      delete doc.appId;
      assert.equal((await sessions.read(SESSION_ID)).appId, null);
    });

    it('the owner can validate the same session again', async function () {
      await validate(APP1, APPS[APP1].apiKey).expect(200);
      await validate(APP1, APPS[APP1].apiKey)
        .expect(200)
        .expect(/"result":true/);
    });

    it('a second application is refused, even with a registered referer', async function () {
      await validate(APP1, APPS[APP1].apiKey).expect(200);
      await validate(APP2, APPS[APP2].apiKey)
        .expect(400)
        .expect(/"msg":"Application unknown"/);

      assert.equal(session.appId, APP1);
    });

    it('an application whose referer do not include the session referer is refused and do not claim it', async function () {
      await validate(APP_OTHER, APPS[APP_OTHER].apiKey)
        .expect(400)
        .expect(/"msg":"Application unknown"/);

      assert.equal(bindStub.called, false);
      assert.equal(session.appId, null);
    });

    it('a session without a referer skips the referer chek but is still owned by the first validator', async function () {
      session.referer = null;

      await validate(APP_OTHER, APPS[APP_OTHER].apiKey)
        .expect(200)
        .expect(/"result":true/);
      await validate(APP1, APPS[APP1].apiKey)
        .expect(400)
        .expect(/"msg":"Application unknown"/);
    });

    it('with an unknown session, it returns a code HTTP 400', async function () {
      mdb.getObject.resolves(null);

      await validate(APP1, APPS[APP1].apiKey)
        .expect(400)
        .expect(/"msg":"Bad Request"/);
      assert.equal(bindStub.called, false);
    });

    it('with no credentials, it returns a code HTTP 403 and binds nothing', async function () {
      await validate().expect(403);
      assert.equal(bindStub.called, false);
    });

    it('with a wrong api key, it returns a code HTTP 403 and binds nothing', async function () {
      await validate(APP1, 'BadKey'.repeat(9)).expect(403);
      assert.equal(bindStub.called, false);
    });
  });

  context('OPTIONAL referer on a session created without one', function () {
    let sandbox = null;
    let session = null;

    beforeEach(function () {
      sandbox = sinon.createSandbox();
      session = {
        ...mdbFixtures.oneKingpinSession,
        referer: null,
        attempts: 0,
        success: false,
        available: true,
        end: null,
        appId: null,
      };

      sandbox.stub(mdb, 'getObject').resolves(session);
      sandbox.stub(mdb, 'putObject').resolves(session);
      sandbox.stub(s3gw, 'getObject').callsFake(async (id) => readFileSync(`./test/fixtures/${id}`));
    });

    afterEach(function () {
      sandbox.restore();
    });

    it('the resource is served when the request has no referer either', async function () {
      await api.endpoint
        .get(`${api.base_path}/challenge/${TOKEN}`)
        .expect(200)
        .expect('Content-Type', /image\/webp/);
    });

    it('the resource is refused when the request suddenly has a referer', async function () {
      await api.endpoint
        .get(`${api.base_path}/challenge/${TOKEN}`)
        .set('referer', 'https://app.net')
        .expect(400)
        .expect(/"msg":".*"/);
    });

    it('the attempt works when the request has no referer either', async function () {
      await api.endpoint
        .get(`${api.base_path}/challenge/${TOKEN}/attempt`)
        .query({ value: attemptValue(session) })
        .expect(200)
        .expect(/"result":true/);
    });

    it('the attempt is refused when the request suddenly has a referer', async function () {
      await api.endpoint
        .get(`${api.base_path}/challenge/${TOKEN}/attempt`)
        .set('referer', 'https://app.net')
        .query({ value: attemptValue(session) })
        .expect(400)
        .expect(/"msg":".*"/);
    });
  });

  context('SESSIONS / bind', function () {
    let sandbox = null;
    let findOneAndUpdate = null;

    beforeEach(function () {
      sandbox = sinon.createSandbox();
      findOneAndUpdate = sandbox.stub();
      sandbox.stub(mdb, 'getModel').resolves({ findOneAndUpdate });
    });

    afterEach(function () {
      sandbox.restore();
    });

    it('only updates sessions that are unowned or already owned by the same application', async function () {
      findOneAndUpdate.resolves({ _id: SESSION_ID, appId: APP1 });

      const doc = await sessions.bind(SESSION_ID, APP1);

      assert.equal(doc.appId, APP1);
      assert.deepEqual(findOneAndUpdate.firstCall.args, [
        { _id: SESSION_ID, $or: [{ appId: null }, { appId: APP1 }] },
        { $set: { appId: APP1 } },
        { new: true },
      ]);
    });

    it('returns null when the session belongs to another application', async function () {
      findOneAndUpdate.resolves(null);
      assert.equal(await sessions.bind(SESSION_ID, APP2), null);
    });

    it('throws when the sessions model is unavailable', async function () {
      mdb.getModel.resolves(null);
      await assert.rejects(sessions.bind(SESSION_ID, APP1));
    });
  });
});
