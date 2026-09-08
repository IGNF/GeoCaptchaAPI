import api from '../api.js';
import sinon from 'sinon';

import cusers from '../../src/backend/cusers.js';
import tokens from '../../src/utils/tokens.js';
import mdb from '../../src/backend/mdb-gw.js';

const adminUser = {
  appId: 'admin',
  apiKey: 'this-is-a-super-secret-key-for-admin',
  role: 'admin',
};

const testUser = {
  _id: '68a1f0305a4d211d1388c5a1',
  appId: 'AppNet',
  email: 'support@app.net',
  referer: ['https://app.net/'],
  role: 'private',
  apiKey: 'hashed-key', // In DB, it's hashed
  createdAt: new Date('2025-08-17T15:07:28.061Z'),
  updatedAt: new Date('2025-08-17T15:07:28.061Z'),
};

// Mongoose returns objects with a `_doc` property containing the data.
const testUserMongooseDoc = { _doc: { ...testUser } };

describe('CUSER ADMIN API TEST SUITE', function () {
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

  context('POST /admin/cuser', function () {
    it('should create a new user and return it with an API key', async function () {
      const newUserData = {
        appId: 'NewApp',
        email: 'new@app.com',
        referer: ['https://newapp.com'],
        role: 'private',
      };
      const generatedKey = 'new-plain-api-key';
      const generatedHash = 'new-hashed-api-key';

      sandbox.stub(cusers, 'find').withArgs('NewApp').resolves(null);
      sandbox.stub(tokens, 'generateKeyAndHash').resolves({ key: generatedKey, hashedKey: generatedHash });
      sandbox.stub(cusers, 'create').resolves({ _doc: { ...newUserData, apiKey: generatedHash } });

      await api.endpoint
        .post(`${api.base_path}/admin/cuser`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .send(newUserData)
        .expect(201)
        .expect('Content-Type', /application\/json/)
        .expect(/"msg":"creating user"/)
        .expect(/"appId":"NewApp"/)
        .expect(/"apiKey":"new-plain-api-key"/);
    });

    it('should return 400 if user already exists', async function () {
      const newUserData = {
        appId: 'AppNet',
        email: 'support@app.net',
        referer: ['https://app.net/'],
        role: 'private',
      };
      sandbox.stub(cusers, 'find').withArgs('AppNet').resolves(testUser);

      await api.endpoint
        .post(`${api.base_path}/admin/cuser`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .send(newUserData)
        .expect(400)
        .expect(/"msg":"user AppNet allready Exists"/);
    });

    it('should return 400 for invalid data', async function () {
      const invalidUserData = {
        appId: 'Invalid App', // space is not allowed
        email: 'not-an-email',
        referer: ['not-a-url'],
        role: 'guest', // not a valid role
      };

      await api.endpoint
        .post(`${api.base_path}/admin/cuser`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .send(invalidUserData)
        .expect(400);
    });
  });

  context('GET /admin/cuser', function () {
    it('should return a list of users', async function () {
      const userList = [testUser];
      sandbox.stub(mdb, 'findPage').resolves(userList);

      const response = await api.endpoint
        .get(`${api.base_path}/admin/cuser`)
        .query({ paginated: true, order: 'newerFirst', nbObjects: 10 })
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"nbObjects":1/)
        .expect(/cursor=1755443248060/);

      if (!Array.isArray(response.body.cusers) || response.body.cusers.length !== 1) {
        throw new Error('response body cuser is not an array of length 1');
      }
    });
  });

  context('GET /admin/cuser/:appId', function () {
    it('should return a single user', async function () {
      sandbox.stub(cusers, 'find').withArgs('AppNet').resolves(testUserMongooseDoc);

      await api.endpoint
        .get(`${api.base_path}/admin/cuser/AppNet`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"appId":"AppNet"/);
    });

    it('should return 404 if user not found', async function () {
      sandbox.stub(cusers, 'find').withArgs('UnknownApp').resolves(null);

      await api.endpoint
        .get(`${api.base_path}/admin/cuser/UnknownApp`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .expect(404)
        .expect(/"msg":"user UnknownApp not found"/);
    });
  });

  context('PUT /admin/cuser/:appId', function () {
    it('should update a user and return 200', async function () {
      const updates = { email: 'new.support@app.net' };
      const findStub = sandbox.stub(cusers, 'find').withArgs('AppNet').resolves(testUser);
      const updateStub = sandbox.stub(cusers, 'update').resolves({ _doc: { ...testUser, ...updates } });

      await api.endpoint
        .put(`${api.base_path}/admin/cuser/AppNet`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .send(updates)
        .expect(200);

      sinon.assert.calledOnce(findStub);
      sinon.assert.calledOnce(updateStub);
    });

    it('should return 404 if user to update is not found', async function () {
      sandbox.stub(cusers, 'find').withArgs('UnknownApp').resolves(null);

      await api.endpoint
        .put(`${api.base_path}/admin/cuser/UnknownApp`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .send({ email: 'some@email.com' })
        .expect(404);
    });

    it('should return 400 if unknwon field is sent', async function () {
      const updates = { emails: 'support@app.net' };

      await api.endpoint
        .put(`${api.base_path}/admin/cuser/AppNet`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .send(updates)
        .expect(400)
        .expect('content-type', /application\/json/)
        .expect(/"msg":"missing of malformed parameter"/);
    });
  });

  context('DELETE /admin/cuser/:appId', function () {
    it('should delete a user and return 204', async function () {
      sandbox.stub(cusers, 'remove').withArgs('AppNet').resolves(true);

      await api.endpoint
        .delete(`${api.base_path}/admin/cuser/AppNet`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .expect(204);
    });

    it('should return 404 if user to delete is not found', async function () {
      sandbox.stub(cusers, 'remove').withArgs('UnknownApp').resolves(false);

      await api.endpoint
        .delete(`${api.base_path}/admin/cuser/UnknownApp`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .expect(404);
    });

    it('should return 400 when trying to delete the admin user', async function () {
      await api.endpoint
        .delete(`${api.base_path}/admin/cuser/admin`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .expect(400)
        .expect(/"msg":"deleting admin is forbidden"/);
    });
  });

  context('POST /admin/cuser/:appId/renew', function () {
    it('should renew api key and return it', async function () {
      const newKey = 'new-renewed-key';
      const newHash = 'new-renewed-hash';
      sandbox.stub(cusers, 'find').withArgs('AppNet').resolves(testUser);
      sandbox.stub(tokens, 'generateKeyAndHash').resolves({ key: newKey, hashedKey: newHash });
      sandbox.stub(cusers, 'renewApiKey').resolves({ ...testUser, apiKey: newHash });

      await api.endpoint
        .post(`${api.base_path}/admin/cuser/AppNet/renew`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"apiKey":"new-renewed-key"/);
    });
  });
});
