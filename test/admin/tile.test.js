import api from '../api.js';

import sinon from 'sinon';
import sharp from 'sharp';
import { readFileSync } from 'fs';

import mdb from '../../src/backend/mdb-gw.js';
import s3gw from '../../src/backend/s3-gw.js';
import oneglobals from '../../src/utils/oneglobals.js';

const _admin_user = {
  appId: 'admin-test',
  apiKey: 'aiuryaeoiruyaerioayzroiuazyeriouazye',
  role: 'admin',
};

const _test_filename = './test/fixtures/test.png';
const _test_id = 'test.png';

describe('ADMIN / TILE TEST SUITE', function () {
  context('GET one tile generated', function () {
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

        // create new tile
        const stubGetTile = sandbox.stub(s3gw, 'getObject');
        stubGetTile.withArgs(_test_id).callsFake(async () => {
          return readFileSync(_test_filename);
        });
      }
    });

    it('with available parameters, it responds with success', async function () {
      const response = await api.endpoint
        .get(`${api.base_path}/admin/tile/${_test_id}`)
        .set('x-app-id', _admin_user.appId)
        .set('x-api-key', _admin_user.apiKey)
        .expect(200)
        .expect('Content-Type', /image\/png/);

      let md = null;
      try {
        const buffer = response.body;
        md = await sharp(buffer).metadata();
      }
      catch (error) {
        throw new Error(error);
      }
      if (
        md.width != oneglobals('KINGPIN_WIDTH') ||
        md.height != oneglobals('KINGPIN_HEIGHT')
      ) {
        throw new Error('Image available but not well sized');
      }
    });
    after('restore stubbed', function () {
      if (api.is_backends_mocked()) {
        sandbox.restore();
      }
    });
  });

  context('DEL one tile generated', function () {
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

        // delete tile
        const stubDeleteTile = sandbox.stub(s3gw, 'deleteObject');
        stubDeleteTile.withArgs(_test_id).callsFake(async () => {
          return true;
        });
      }
    });

    it('with available parameters, it responds with success', async function () {
      await api.endpoint
        .del(`${api.base_path}/admin/tile/${_test_id}`)
        .set('x-app-id', _admin_user.appId)
        .set('x-api-key', _admin_user.apiKey)
        .expect(204);
    });

    it('with unavailable parameters, it responds with error', async function () {
      await api.endpoint
        .del(`${api.base_path}/admin/tile/toto.png`)
        .set('x-app-id', _admin_user.appId)
        .set('x-api-key', _admin_user.apiKey)
        .expect(400);
    });

    it('with no available token, it responds with error', async function () {
      await api.endpoint
        .del(`${api.base_path}/admin/tile/toto.png`)
        .expect(403);
    });

    after('restore stubbed', function () {
      if (api.is_backends_mocked()) {
        sandbox.restore();
      }
    });
  });
});
