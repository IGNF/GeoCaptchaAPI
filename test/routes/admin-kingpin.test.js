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

// A kingpin captcha as stored in DB, with a sample _id
const testKingpin = {
  _id: '68a1f0305a4d211d1388c5a2',
  ...mdbFixtures.listOfDocuments[0],
};

// A tinder object as sent to POST /admin/kingpin
/*const testTinderKingpin = {
  id: '570',
  zipcode: '02000',
  x: 66857,
  y: 44689,
  z: 17,
  mode: 'scan',
  ok: '1',
};*/

describe('KINGPIN ADMIN API TEST SUITE', function () {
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

  context('GET /admin/kingpin', function () {
    it('should return a list of kingpin captchas', async function () {
      const kingpinList = [testKingpin];
      sandbox.stub(mdb, 'findPage').resolves(kingpinList);

      const response = await api.endpoint
        .get(`${api.base_path}/admin/kingpin`)
        .query({ paginated: true, order: 'newerFirst', nbObjects: 10 })
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"nbObjects":1/)
        .expect(/cursor=2024-12-01T10%3A59%3A47.950Z/);

      const { kingpin } = response.body;

      if (!Array.isArray(kingpin) || kingpin.length !== 1) {
        throw new Error('response body kingpins is not an array of length 1');
      }

      for (const key of ['_id', 'name', 'tileMatrix', 'backendId', 'frontendId', 'inactive']) {
        if (kingpin[0][key] !== testKingpin[key]) {
          throw new Error(`response body kingpins ${key} value is not the same as original kingpin`);
        }
      }
    });
  });

  context('POST /admin/kingpin', function () {
    /*it('should add a new kingpin captcha and return 201', async function () {
      sandbox.stub(mdb, 'findObjectByName').resolves(null);
      const s3stub = sandbox.stub(s3gw, 'putObject').resolves(true);
      const mdbStub = sandbox.stub(mdb, 'createObject').resolves(testKingpin);

      await api.endpoint
        .post(`${api.base_path}/admin/kingpin`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .send(testTinderKingpin)
        .expect(201);

      sinon.assert.calledTwice(s3stub);
      sinon.assert.calledOnce(mdbStub);
    });*/
    /*it('should return 400 if captcha already exists', async function () {
      sandbox.stub(mdb, 'findObjectByName').resolves(testKingpin);

      await api.endpoint
        .post(`${api.base_path}/admin/kingpin`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .send(testTinderKingpin)
        .expect(400)
        .expect(/"msg":"kingpin captcha 570-02000 already exists"/);
    });*/
  });

  context('GET /admin/kingpin/:kingpinId', function () {
    it('should return a single kingpin captcha', async function () {
      sandbox
        .stub(mdb, 'findObjectByName')
        .withArgs(oneglobals.get('COLLECTION_KINGPINS'), testKingpin.name)
        .resolves(testKingpin);

      const response = await api.endpoint
        .get(`${api.base_path}/admin/kingpin/${testKingpin.name}`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .expect(200)
        .expect('Content-Type', /application\/json/);

      for (const key of ['_id', 'name', 'tileMatrix', 'backendId', 'frontendId', 'inactive']) {
        if (response.body.kingpin[key] !== testKingpin[key]) {
          throw new Error(`response body kingpin ${key} value is not the same as original kingpin`);
        }
      }
    });

    it('should return 400 if captcha not found', async function () {
      sandbox.stub(mdb, 'findObjectByName').resolves(null);

      await api.endpoint
        .get(`${api.base_path}/admin/kingpin/unknown-id`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .expect(400)
        .expect('Content-Type', /application\/json/)
        .expect(/"msg":"no object"/);
    });
  });

  context('DELETE /admin/kingpin/:kingpinId', function () {
    it('should delete a captcha and return 204', async function () {
      sandbox
        .stub(mdb, 'deleteObjectByName')
        .withArgs(oneglobals.get('COLLECTION_KINGPINS'), testKingpin.name)
        .resolves(true);

      await api.endpoint
        .delete(`${api.base_path}/admin/kingpin/${testKingpin.name}`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .expect(204);
    });

    it('should return 400 if captcha to delete is not found', async function () {
      sandbox
        .stub(mdb, 'deleteObjectByName')
        .withArgs(oneglobals.get('COLLECTION_KINGPINS'), 'unknown-id')
        .resolves(false);

      await api.endpoint
        .delete(`${api.base_path}/admin/kingpin/unknown-id`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .expect(400)
        .expect('Content-Type', /application\/json/)
        .expect(/"msg":"kingpin deletion failed"/);
    });
  });

  context('POST /admin/kingpin/:kingpinId/deactivate', function () {
    it('should return 200 if captcha successfully deactivated', async function () {
      sandbox.stub(mdb, 'deactivate').resolves(true);

      await api.endpoint
        .post(`${api.base_path}/admin/kingpin/unknown-id/deactivate`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"msg":"kingpin deactivated"/);
    });

    it('should return 400 if captcha to deactivate is not found', async function () {
      sandbox.stub(mdb, 'deactivate').resolves(false);

      await api.endpoint
        .post(`${api.base_path}/admin/kingpin/unknown-id/deactivate`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .expect(400)
        .expect('Content-Type', /application\/json/)
        .expect(/"msg":"no kingpin available"/);
    });
  });
});
