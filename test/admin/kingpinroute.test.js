import api from '../api.js';

import sinon from 'sinon';
import { expect } from 'chai';
import util from 'util';

import oneglobals from '../../src/utils/oneglobals.js';
import s3gw from '../../src/backend/s3-gw.js';
import mdb from '../../src/backend/mdb-gw.js';
import wmts from '../../src/geopf/wmts.js';
import { readFileSync } from 'fs';

import mdbFixtures from '../fixtures/mdb_fixtures.js';

import onelogs from '../../src/utils/onelogs.js';
//onelogs.setLogLevel('debug');

const _admin_user = {
  appId: 'admin-test',
  apiKey: 'aiuryaeoiruyaerioayzroiuazyeriouazye',
  role: 'admin',
};

const _bad_kingpin_1 = {};

const _bad_kingpin_2 = {
  id: 'arezr',
  zipcode: 'AZEAA',
};

describe('ADMIN / KINGPIN TEST SUITE', function () {
  context('POST one new kingpin ', function () {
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

        // create new kingpin
        const stubCreateObject = sandbox.stub(mdb, 'putObject');
        stubCreateObject.callsFake(async () => {
          return mdbFixtures.listOfDocuments[0];
        });

        const tileInfo = {
          etag: 'c0212f01fd04b3e85c9a245cd8e1e98d',
          versionId: '1723535645.648776',
        };

        // create new tile
        const stubPutTile = sandbox.stub(s3gw, 'putObject');
        stubPutTile.callsFake(async () => {
          return tileInfo;
        });

        // WMTS GET
        const stubWMTSGet = sandbox.stub(wmts, 'tile');
        stubWMTSGet.callsFake(async () => {
          return readFileSync('./test/fixtures/test.png');
        });
      }
    });

    it('with available parameters, it responds with success', async function () {
      await api.endpoint
        .post(`${api.base_path}/admin/kingpin`)
        .set('x-app-id', _admin_user.appId)
        .set('x-api-key', _admin_user.apiKey)
        .send(mdbFixtures.oneInKingpin)
        .expect(201)
        .expect(/"msg":"kingpin added or updated"/);
    });

    it('with no parameters, it responds with error', async function () {
      await api.endpoint
        .post(`${api.base_path}/admin/kingpin`)
        .set('x-app-id', _admin_user.appId)
        .set('x-api-key', _admin_user.apiKey)
        .send(_bad_kingpin_1)
        .expect(400);
    });

    it('with bad parameters, it responds with error', async function () {
      await api.endpoint
        .post(`${api.base_path}/admin/kingpin`)
        .set('x-app-id', _admin_user.appId)
        .set('x-api-key', _admin_user.apiKey)
        .send(_bad_kingpin_2)
        .expect(400);
    });

    after('restore stubbed', function () {
      if (api.is_backends_mocked()) {
        sandbox.restore();
      }
    });
  });

  context('GET kingpin listing', function () {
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

        // get kingpin challenge
        const stubGetRandomObjects = sandbox.stub(mdb, 'findAll');
        stubGetRandomObjects.callsFake(async () => {
          return mdbFixtures.listOfDocuments.slice(2, 7);
        });

        // create new session
        const stubCreateObject = sandbox.stub(mdb, 'createObject');
        stubCreateObject.callsFake(async () => {
          return mdbFixtures.oneKingpinSession;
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

    it('with available parameters, it responds with listing', async function () {
      await api.endpoint
        .get(`${api.base_path}/admin/kingpin`)
        .set('x-app-id', _admin_user.appId)
        .set('x-api-key', _admin_user.apiKey)
        .query({ firstObject: 3, nbObjects: 5 })
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"nbObjects":5/);
    });

    it('with 0 sized array parameters, it should return a code HTTP 400', async function () {
      await api.endpoint
        .get(`${api.base_path}/admin/kingpin`)
        .set('x-app-id', _admin_user.appId)
        .set('x-api-key', _admin_user.apiKey)
        .query({ firstObject: 0, nbObjects: 4 })
        .expect(400)
        .expect('Content-Type', /application\/json/)
        .expect(/{"msg":".*"}/);
    });

    it('with too big array length parameters, it should return a code HTTP 400', async function () {
      await api.endpoint
        .get(`${api.base_path}/admin/kingpin`)
        .set('x-app-id', _admin_user.appId)
        .set('x-api-key', _admin_user.apiKey)
        .query({ firstObject: 1, nbObjects: 21 })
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

  context('GET one kingpin', function () {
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

        // create one kingpin
        const stubFindObject = sandbox.stub(mdb, 'findObjectByName');
        stubFindObject
          .withArgs('kingpins', mdbFixtures.listOfDocuments[0].name)
          .callsFake(async () => {
            return mdbFixtures.listOfDocuments[0];
          });

        stubFindObject.withArgs('kingpins', 'thebadid').callsFake(async () => {
          return null;
        });
      }
    });

    it('with available parameters, it responds with success', async function () {
      await api.endpoint
        .get(
          `${api.base_path}/admin/kingpin/${mdbFixtures.listOfDocuments[0].name}`,
        )
        .set('x-app-id', _admin_user.appId)
        .set('x-api-key', _admin_user.apiKey)
        .expect(200)
        .expect('Content-Type', /application\/json/);
    });

    it('with inexistant captcha name, it should return a code HTTP 400', async function () {
      await api.endpoint
        .get(`${api.base_path}/admin/kingpin/thebadid`)
        .set('x-app-id', _admin_user.appId)
        .set('x-api-key', _admin_user.apiKey)
        .query({ firstObject: 1, nbObjects: 21 })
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

  context('DEL one kingpin generated', function () {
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

        // delete one kingpin
        const stubDeleteObject = sandbox.stub(mdb, 'deleteObjectByName');
        stubDeleteObject
          .withArgs('kingpins', mdbFixtures.listOfDocuments[0].name)
          .callsFake(async () => {
            return true;
          });

        stubDeleteObject
          .withArgs('kingpins', 'thebadid')
          .callsFake(async () => {
            return false;
          });
      }
    });

    it('with available parameters, it deletes ont kingpin ', async function () {
      await api.endpoint
        .del(
          `${api.base_path}/admin/kingpin/${mdbFixtures.listOfDocuments[0].name}`,
        )
        .set('x-app-id', _admin_user.appId)
        .set('x-api-key', _admin_user.apiKey)
        .expect(204);
    });

    it('with inexistant captcha name, it should return a code HTTP 400', async function () {
      await api.endpoint
        .del(`${api.base_path}/admin/kingpin/thebadid`)
        .set('x-app-id', _admin_user.appId)
        .set('x-api-key', _admin_user.apiKey)
        .expect(400)
        .expect('Content-Type', /application\/json/)
        .expect(/"msg":".*"/);
    });

    after('restore stubbed', function () {
      if (api.is_backends_mocked()) {
        sandbox.restore();
      }
    });
  });

  context('POST deactivate one kingpin ', function () {
    let sandbox = null;
    let doc = null;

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

        doc = mdbFixtures.docTestPutObject;

        // create new kingpin
        const stubDeactivateObject = sandbox.stub(mdb, 'deactivate');
        stubDeactivateObject
          .withArgs(oneglobals('COLLECTION_KINGPINS'), doc._id)
          .callsFake(async () => {
            onelogs.msg('debug', 'calls fake deactivate : ok');
            doc = {
              ...doc,
              inactive: true,
            };

            return doc;
          });

        stubDeactivateObject
          .withArgs(oneglobals('COLLECTION_KINGPINS'), 'bad-id')
          .callsFake(async () => {
            onelogs.msg('debug', 'calls fake deactivate : ko');
            return false;
          });
      }
    });

    it('with available kingpin, it deactivates', async function () {
      await api.endpoint
        .post(
          `${api.base_path}/admin/kingpin/${mdbFixtures.docTestPutObject._id}/deactivate`,
        )
        .set('x-app-id', _admin_user.appId)
        .set('x-api-key', _admin_user.apiKey)
        .expect(200)
        .expect(/"msg":"kingpin deactivated"/);

      expect(doc.inactive).to.be.true;
    });

    it('with unavailable kingpin, it responds with error', async function () {
      await api.endpoint
        .post(`${api.base_path}/admin/kingpin/bad-id/deactivate`)
        .set('x-app-id', _admin_user.appId)
        .set('x-api-key', _admin_user.apiKey)
        .expect(400);
    });

    after('restore stubbed', function () {
      if (api.is_backends_mocked()) {
        sandbox.restore();
      }
    });
  });
});
