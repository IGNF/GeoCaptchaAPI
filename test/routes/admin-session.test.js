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
  let sandbox;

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
      const sessionList = [testSession];
      sandbox.stub(mdb, 'findAll').withArgs(oneglobals.get('COLLECTION_SESSIONS'), 1, 10).resolves(sessionList);

      const response = await api.endpoint
        .get(`${api.base_path}/admin/session`)
        .query({ firstObject: 1, nbObjects: 10 })
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .expect(200);

      response.body.should.have.property('captcha').with.lengthOf(1);
      response.body.captcha[0].should.have.property('_id', testSession._id);
      response.body.should.have.property('nbObjects', 1);
    });

    it('should return 400 for invalid pagination', async function () {
      await api.endpoint
        .get(`${api.base_path}/admin/session`)
        .query({ firstObject: 'a', nbObjects: 'b' })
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

      const response = await api.endpoint
        .get(`${api.base_path}/admin/session/${testSession._id}`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .expect(200);

      response.body.should.have.property('_id', testSession._id);
      response.body.captcha.should.have.property('type', 'kingpin');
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
      sandbox.stub(mdb, 'removeObject').withArgs(oneglobals.get('COLLECTION_SESSIONS'), testSession._id).resolves(true);

      await api.endpoint
        .delete(`${api.base_path}/admin/session/${testSession._id}`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .expect(204);
    });

    it('should return 404 if session to delete is not found', async function () {
      const unknownId = '000000000000000000000000';
      sandbox.stub(mdb, 'removeObject').withArgs(oneglobals.get('COLLECTION_SESSIONS'), unknownId).resolves(false);

      await api.endpoint
        .delete(`${api.base_path}/admin/session/${unknownId}`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .expect(404);
    });
  });
});
