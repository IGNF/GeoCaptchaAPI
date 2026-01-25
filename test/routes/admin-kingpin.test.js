import api from '../api.js';
import sinon from 'sinon';

import cusers from '../../src/backend/cusers.js';
import mdb from '../../src/backend/mdb-gw.js';
import s3gw from '../../src/backend/s3-gw.js';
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
const testTinderKingpin = {
  id: '570',
  zipcode: '02000',
  x: 66857,
  y: 44689,
  z: 17,
  mode: 'scan',
  ok: '1',
};

describe('KINGPIN ADMIN API TEST SUITE', function () {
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

  context('GET /admin/kingpin', function () {
    it('should return a list of kingpin captchas', async function () {
      const kingpinList = [testKingpin];
      sandbox.stub(mdb, 'findAll').withArgs(oneglobals.get('COLLECTION_KINGPINS'), 1, 10).resolves(kingpinList);

      const response = await api.endpoint
        .get(`${api.base_path}/admin/kingpin`)
        .query({ firstObject: 1, nbObjects: 10 })
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .expect(200);

      response.body.should.have.property('captcha').with.lengthOf(1);
      response.body.captcha[0].should.have.property('name', testKingpin.name);
      response.body.should.have.property('nbObjects', 1);
    });
  });

  context('POST /admin/kingpin', function () {
    it('should add a new kingpin captcha and return 201', async function () {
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
    });

    it('should return 400 if captcha already exists', async function () {
      sandbox.stub(mdb, 'findObjectByName').resolves(testKingpin);

      await api.endpoint
        .post(`${api.base_path}/admin/kingpin`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .send(testTinderKingpin)
        .expect(400)
        .expect(/"msg":"kingpin captcha 570-02000 already exists"/);
    });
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
        .expect(200);

      response.body.should.have.property('name', testKingpin.name);
    });

    it('should return 404 if captcha not found', async function () {
      sandbox.stub(mdb, 'findObjectByName').resolves(null);

      await api.endpoint
        .get(`${api.base_path}/admin/kingpin/unknown-id`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .expect(404);
    });
  });

  context('DELETE /admin/kingpin/:kingpinId', function () {
    it('should delete a captcha and return 204', async function () {
      sandbox.stub(mdb, 'findObjectByName').resolves(testKingpin);
      sandbox.stub(s3gw, 'deleteObject').resolves(true);
      sandbox.stub(mdb, 'deleteObjectByName').resolves(true);

      await api.endpoint
        .delete(`${api.base_path}/admin/kingpin/${testKingpin.name}`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .expect(204);
    });

    it('should return 404 if captcha to delete is not found', async function () {
      sandbox.stub(mdb, 'findObjectByName').resolves(null);

      await api.endpoint
        .delete(`${api.base_path}/admin/kingpin/unknown-id`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .expect(404);
    });
  });

  context('POST /admin/kingpin/:kingpinId/deactivate', function () {
    it('should return 404 if captcha to deactivate is not found', async function () {
      sandbox.stub(mdb, 'deactivate').resolves(null);

      await api.endpoint
        .post(`${api.base_path}/admin/kingpin/unknown-id/deactivate`)
        .set('x-app-id', adminUser.appId)
        .set('x-api-key', adminUser.apiKey)
        .expect(404);
    });
  });
});
