import api from '../api.js';
import sinon from 'sinon';

import cusers from '../../src/backend/cusers.js';
import mdb from '../../src/backend/mdb-gw.js';
import oneglobals from '../../src/utils/oneglobals.js';
import mdbFixtures from '../fixtures/mdb_fixtures.js';

const adminUser = {
  appId: 'admin',
  apiKey: 'this-is-a-super-secret-key-for-admin',
  role: 'admin',
};

const testSession = mdbFixtures.oneKingpinSession;

describe('SESSION ADMIN API TEST SUITE', function () {
  let sandbox = null;

  beforeEach(function () {
    sandbox = sinon.createSandbox();
    // Stub the authentication for all admin routes
    const stubValidate = sandbox.stub(cusers, 'validateCredentials');
    stubValidate.withArgs(adminUser.appId, adminUser.apiKey).resolves('admin');
    stubValidate.rejects(new Error('Invalid credentials')); // Default reject
  });

  afterEach(function () {
    sandbox.restore();
  });

  context('GET /admin/session', function () {
    it('should return a list of sessions', async function () {
      const sessionList = mdbFixtures.orderedKingpinSessions;
      const findPageStub = sandbox.stub(mdb, 'findPage');
      findPageStub.resolves(sessionList);

      const response = await api.endpoint
        .get(`${api.base_path}/admin/session`)
        .query({ paginated: true, order: 'olderFirst', nbObjects: 10 })
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"nbObjects":6/)
        .expect(/"next":".*paginated=true/)
        .expect(/"next":".*order=olderFirst/)
        .expect(/"next":".*nbObjects=10/)
        .expect(/"next":".*fields=captcha/)
        .expect(/"next":".*fields=ip/)
        .expect(/"next":".*fields=success/)
        .expect(/"next":".*fields=attempts/)
        .expect(/"next":".*fields=available/)
        .expect(/"next":".*fields=begin/)
        .expect(/"next":".*fields=end/)
        .expect(/"next":".*fields=referer/)
        .expect(/"next":".*fields=visited/)
        .expect(/"next":".*fields=response/)
        .expect(/"next":".*fields=createdAt/)
        .expect(/"next":".*fields=updatedAt/)
        .expect(/"next":".*cursor=1733227195001/);

      if (!Array.isArray(response.body.sessions) || response.body.sessions.length !== 6) {
        throw new Error('response body session is not an array of length 6');
      }

      if (!response.body.next.includes('paginated=true')) {
        throw new Error('response body session is not an array of length 6');
      }
    });

    it('should return 400 for invalid pagination', async function () {
      await api.endpoint
        .get(`${api.base_path}/admin/session`)
        .query({ paginated: 123, nbObjects: 'b' })
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .expect(400);
    });
  });

  context('GET /admin/session/:sessionId', function () {
    it('should return a single session', async function () {
      sandbox
        .stub(mdb, 'getObject')
        .withArgs(oneglobals.get('COLLECTION_SESSIONS'), testSession._id)
        .resolves(testSession);

      await api.endpoint
        .get(`${api.base_path}/admin/session/${testSession._id}`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"type":"kingpin"/)
        .expect(/"_id":"5e1a0651741b255ddda996c4"/);
    });

    it('should return 404 if session not found', async function () {
      const unknownId = '000000000000000000000000';
      sandbox.stub(mdb, 'getObject').withArgs(oneglobals.get('COLLECTION_SESSIONS'), unknownId).resolves(null);

      await api.endpoint
        .get(`${api.base_path}/admin/session/${unknownId}`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .expect(404);
    });
  });

  context('DELETE /admin/session/:sessionId', function () {
    it('should delete a session and return 204', async function () {
      sandbox
        .stub(mdb, 'deleteObjectById')
        .withArgs(oneglobals.get('COLLECTION_SESSIONS'), testSession._id)
        .resolves(true);

      await api.endpoint
        .delete(`${api.base_path}/admin/session/${testSession._id}`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .expect(204);
    });

    it('should return 404 if session to delete is not found', async function () {
      const unknownId = '000000000000000000000000';
      sandbox.stub(mdb, 'deleteObjectById').withArgs(oneglobals.get('COLLECTION_SESSIONS'), unknownId).resolves(false);

      await api.endpoint
        .delete(`${api.base_path}/admin/session/${unknownId}`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .expect(404);
    });
  });
});
