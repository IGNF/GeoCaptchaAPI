import api from '../api.js';

import sinon from 'sinon';
import sharp from 'sharp';
import { readFileSync } from 'fs';
import { expect } from 'chai';

import mdb from '../../src/backend/mdb-gw.js';
import s3Fixtures from '../fixtures/s3_fixtures.js';
import s3gw from '../../src/backend/s3-gw.js';
import oneglobals from '../../src/utils/oneglobals.js';
import onelogs from '../../src/utils/onelogs.js';
import imgCompare from '../utils/colorimetry_mse.js';

const _admin_user = {
  appId: 'admin-test',
  apiKey: 'aiuryaeoiruyaerioayzroiuazyeriouazye',
  role: 'admin',
};

const _test_filename = './test/fixtures/test.png';
const _test_id = 'test.png';
const _fake_id = 'test-bidon.png';

describe('ADMIN / TILE TEST SUITE', function () {
  context('GET tiles listing', function () {
    let sandbox = null;
    let stubFindUser = null;
    let countFindUser = 0;
    let stubGetObjects = null;
    const firstObject = 2;
    const nbObjects = 5;

    before('stubbing', function () {
      sandbox = sinon.createSandbox();

      // get tiles listing
      stubGetObjects = sandbox.stub(s3gw, 'findAll');
      stubGetObjects
        .withArgs(firstObject.toString(), nbObjects.toString())
        .callsFake(async () => {
          onelogs.msg('debug', 'sub / s3gw / findAll');
          return s3Fixtures.listOfTiles.slice(
            firstObject - 1,
            firstObject + nbObjects - 1,
          );
        });

      // get cuser with admin role
      stubFindUser = sandbox.stub(mdb, 'findUserCredentials');
      stubFindUser
        .withArgs(_admin_user.appId, _admin_user.apiKey)
        .callsFake(async () => {
          onelogs.msg('debug', 'stub / mdb / findUserCredentials');
          return 'admin';
        });
    });

    it('with available parameters, it responds with listing', async function () {
      const response = await api.endpoint
        .get(`${api.base_path}/admin/tile`)
        .set('x-app-id', _admin_user.appId)
        .set('x-api-key', _admin_user.apiKey)
        .query({ firstObject, nbObjects })
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"nbObjects":5/);

      expect(response.body.tiles).to.eql(
        s3Fixtures.listOfTiles.slice(
          firstObject - 1,
          firstObject + nbObjects - 1,
        ),
      );
      expect(
        stubFindUser.withArgs(_admin_user.appId, _admin_user.apiKey).callCount,
      ).to.eql(++countFindUser);
      expect(
        stubGetObjects.withArgs(firstObject.toString(), nbObjects.toString())
          .callCount,
      ).to.eql(1);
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

      expect(
        stubFindUser.withArgs(_admin_user.appId, _admin_user.apiKey).callCount,
      ).to.eql(++countFindUser);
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

      expect(
        stubFindUser.withArgs(_admin_user.appId, _admin_user.apiKey).callCount,
      ).to.eql(++countFindUser);
    });

    it('with bad formated parameters, it should return a code HTTP 400', async function () {
      await api.endpoint
        .get(`${api.base_path}/admin/kingpin`)
        .set('x-app-id', _admin_user.appId)
        .set('x-api-key', _admin_user.apiKey)
        .query({ firstObject: 'a', nbObjects: 5 })
        .expect(400)
        .expect('Content-Type', /application\/json/)
        .expect(/{"msg":".*"}/);

      expect(
        stubFindUser.withArgs(_admin_user.appId, _admin_user.apiKey).callCount,
      ).to.eql(++countFindUser);
    });

    after('restore stubbed', function () {
      sandbox.restore();
    });
  });

  context('GET one tile generated', function () {
    let sandbox = null;
    let stubFindUser = null;
    let countFindUser = 0;
    let stubGetTile = null;
    let stubExistsTile = null;

    before('stubbing', function () {
      sandbox = sinon.createSandbox();

      // get cuser
      stubFindUser = sandbox.stub(mdb, 'findUserCredentials');
      stubFindUser
        .withArgs(_admin_user.appId, _admin_user.apiKey)
        .callsFake(async () => {
          return 'admin';
        });

      // get tile
      stubGetTile = sandbox.stub(s3gw, 'getObject');
      stubGetTile.withArgs(_test_id).callsFake(async () => {
        return readFileSync(_test_filename);
      });

      // exists tile
      stubExistsTile = sandbox.stub(s3gw, 'objectExists');
      stubExistsTile.withArgs(_test_id).callsFake(async () => {
        return true;
      });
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
        md = await sharp(response.body).metadata();
        const image1 = await sharp(response.body)
          .raw()
          .toBuffer({ resolveWithObject: true });

        const image2 = await sharp(_test_filename)
          .raw()
          .toBuffer({ resolveWithObject: true });

        onelogs.msg('debug', 'comparing images');
        imgCompare.compare_pixel_to_pixel(image1, image2);
      }
      catch (error) {
        throw new Error(error);
      }
      if (
        md.width != oneglobals.get('KINGPIN_WIDTH') ||
        md.height != oneglobals.get('KINGPIN_HEIGHT')
      ) {
        throw new Error('Image available but not well sized');
      }
      expect(stubGetTile.withArgs(_test_id).callCount).to.be.eql(1);
      expect(
        stubFindUser.withArgs(_admin_user.appId, _admin_user.apiKey).callCount,
      ).to.be.eql(++countFindUser);
    });

    it('with not available parameters, it responds with error', async function () {
      await api.endpoint
        .get(`${api.base_path}/admin/tile/${_fake_id}`)
        .set('x-app-id', _admin_user.appId)
        .set('x-api-key', _admin_user.apiKey)
        .expect(400)
        .expect('Content-Type', /application\/json/);

      expect(
        stubFindUser.withArgs(_admin_user.appId, _admin_user.apiKey).callCount,
      ).to.be.eql(++countFindUser);
    });

    it('with no available token, it responds with error', async function () {
      await api.endpoint
        .del(`${api.base_path}/admin/tile/toto.png`)
        .expect(403);

      expect(
        stubFindUser.withArgs(_admin_user.appId, _admin_user.apiKey).callCount,
      ).to.be.eql(countFindUser);
    });

    after('restore stubbed', function () {
      sandbox.restore();
    });
  });

  context('DEL one tile generated', function () {
    let sandbox = null;
    let stubFindUser = null;
    let countFindUser = 0;
    let stubDeleteTile = null;

    before('stubbing', function () {
      sandbox = sinon.createSandbox();

      // get cuser
      stubFindUser = sandbox.stub(mdb, 'findUserCredentials');
      stubFindUser
        .withArgs(_admin_user.appId, _admin_user.apiKey)
        .callsFake(async () => {
          return 'admin';
        });

      // delete tile
      stubDeleteTile = sandbox.stub(s3gw, 'deleteObject');
      stubDeleteTile.withArgs(_test_id).callsFake(async () => {
        return true;
      });
    });

    it('with available parameters, it responds with success', async function () {
      await api.endpoint
        .del(`${api.base_path}/admin/tile/${_test_id}`)
        .set('x-app-id', _admin_user.appId)
        .set('x-api-key', _admin_user.apiKey)
        .expect(204);

      expect(stubDeleteTile.withArgs(_test_id).callCount).to.be.eql(1);
      expect(
        stubFindUser.withArgs(_admin_user.appId, _admin_user.apiKey).callCount,
      ).to.be.eql(++countFindUser);
    });

    it('with unavailable parameters, it responds with error', async function () {
      await api.endpoint
        .del(`${api.base_path}/admin/tile/toto.png`)
        .set('x-app-id', _admin_user.appId)
        .set('x-api-key', _admin_user.apiKey)
        .expect(400);

      expect(
        stubFindUser.withArgs(_admin_user.appId, _admin_user.apiKey).callCount,
      ).to.be.eql(++countFindUser);
    });

    it('with no available token, it responds with error', async function () {
      await api.endpoint
        .del(`${api.base_path}/admin/tile/toto.png`)
        .expect(403);
    });

    after('restore stubbed', function () {
      sandbox.restore();
    });
  });
});
