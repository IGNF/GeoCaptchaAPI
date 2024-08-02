import api from '../api.js';

import oneglobals from '../../src/utils/oneglobals.js';
import utils from '../utils.js';
//import util from 'util';
import s3GW from '../../src/backend/s3-gw.js';
import mdb from '../../src/backend/mdb-gw.js';

//import onelogs from '../../src/utils/onelogs.js';
//onelogs.setLogLevel('debug');

const _admin_user = {
  appId: 'admin-test',
  apiKey: 'aiuryaeoiruyaerioayzroiuazyeriouazye',
  role: 'admin',
};

const _kingpin = {
  id: '12895',
  x: '16242',
  y: '11495',
  z: '15',
  zipcode: '44000',
  mode: 'scan',
  ok: '1',
};
const _kingpinName = `${_kingpin.id}-${_kingpin.zipcode}`;

const _bad_kingpin_1 = {};

const _bad_kingpin_2 = {
  id: 'arezr',
  zipcode: 'AZEAA',
};

describe('ADMIN / KINGPIN TEST SUITE', function () {
  before(
    'generate admin tokens && delete data tests',
    async function prep_admin_captcha_tests() {
      await utils.create_user(_admin_user);
      await mdb.deleteObject(oneglobals('COLLECTION_KINGPINS'), _kingpinName);
    },
  );

  describe('POST one new kingpin ', function () {
    context('with available parameters', function () {
      it('responds with success', function (done) {
        api.endpoint
          .post(`${api.base_path}/admin/kingpin`)
          .proxy(api.proxy)
          .set('x-app-id', _admin_user.appId)
          .set('x-api-key', _admin_user.apiKey)
          .send(_kingpin)
          .expect(201)
          .expect(/"msg":"kingpin added or updated"/)
          .end(async (err) => {
            if (err) return done(err);
            const doc = await mdb.findObject(
              oneglobals('COLLECTION_KINGPINS'),
              _kingpinName,
            );
            if (doc === null) {
              return done(new Error('no kingpin created in db'));
            }
            if (
              doc.name !== _kingpinName ||
              doc.tileCoord.x !== parseInt(_kingpin.x) ||
              doc.tileCoord.y !== parseInt(_kingpin.y) ||
              doc.tileMatrix !== parseInt(_kingpin.z) ||
              doc.backendId !== `${_kingpinName}-backend.png` ||
              doc.frontendId !== `${_kingpinName}-frontend.png`
            ) {
              return done(
                new Error(`document created has field errors: ${doc}`),
              );
            }
            if (
              (await s3GW.getObject(`${_kingpinName}-frontend.png`)) === null
            ) {
              return done(new Error('no image uploaded in S3'));
            }
            if (
              (await s3GW.getObject(`${_kingpinName}-backend.png`)) === null
            ) {
              return done(new Error('no image uploaded in S3'));
            }

            return done();
          });
      });
    });

    context('with no parameters', function () {
      it('responds with error', function (done) {
        api.endpoint
          .post(`${api.base_path}/admin/kingpin`)
          .proxy(api.proxy)
          .set('x-app-id', _admin_user.appId)
          .set('x-api-key', _admin_user.apiKey)
          .send(_bad_kingpin_1)
          .expect(400, done);
      });
    });

    context('with empty parameters', function () {
      it('responds with error', function (done) {
        api.endpoint
          .post(`${api.base_path}/admin/kingpin`)
          .proxy(api.proxy)
          .set('x-app-id', _admin_user.appId)
          .set('x-api-key', _admin_user.apiKey)
          .send(_bad_kingpin_2)
          .expect(400, done);
      });
    });
  });

  describe('GET kingpin listing', function () {
    context('with available parameters', function () {
      it('responds with listing', function (done) {
        api.endpoint
          .get(`${api.base_path}/admin/kingpin`)
          .proxy(api.proxy)
          .set('x-app-id', _admin_user.appId)
          .set('x-api-key', _admin_user.apiKey)
          .query({ firstObject: 1, nbObjects: 1 })
          .expect(200)
          .expect('Content-Type', /application\/json/)
          .expect(/"nbObjects":1/)
          .end((err, response) => {
            if (err) return done(err);
            if (response.body.kingpin.length !== 1) {
              return done(new Error('incomplete captcha Array'));
            }
            if (
              !('x' in response.body.kingpin[0].tileCoord) ||
              !('y' in response.body.kingpin[0].tileCoord) ||
              !('name' in response.body.kingpin[0]) ||
              !('tileMatrix' in response.body.kingpin[0]) ||
              !('backendId' in response.body.kingpin[0]) ||
              !('frontendId' in response.body.kingpin[0])
            ) {
              return done(new Error('captchas syntax error'));
            }

            return done();
          });
      });
    });

    context('with 0 sized array parameters', function () {
      it('should return a code HTTP 400', function (done) {
        api.endpoint
          .get(`${api.base_path}/admin/kingpin`)
          .proxy(api.proxy)
          .set('x-app-id', _admin_user.appId)
          .set('x-api-key', _admin_user.apiKey)
          .query({ firstObject: 0, nbObjects: 4 })
          .expect(400)
          .expect('Content-Type', /application\/json/)
          .expect(/{"msg":".*"}/, done);
      });
    });

    context('with too big array length parameters', function () {
      it('should return a code HTTP 400', function (done) {
        api.endpoint
          .get(`${api.base_path}/admin/kingpin`)
          .proxy(api.proxy)
          .set('x-app-id', _admin_user.appId)
          .set('x-api-key', _admin_user.apiKey)
          .query({ firstObject: 1, nbObjects: 21 })
          .expect(400)
          .expect('Content-Type', /application\/json/)
          .expect(/{"msg":".*"}/, done);
      });
    });
  });

  describe('GET one kingpin generated', function () {
    context('with available parameters', function () {
      it('responds with success', function (done) {
        api.endpoint
          .get(`${api.base_path}/admin/kingpin/${_kingpinName}`)
          .proxy(api.proxy)
          .set('x-app-id', _admin_user.appId)
          .set('x-api-key', _admin_user.apiKey)
          .expect(200)
          .expect('Content-Type', /application\/json/)
          .end(async (err, response) => {
            if (err) return done(err);
            if (response.body.kingpin.name !== _kingpinName) {
              return done(new Error('no name'));
            }
            if (
              !(
                'x' in response.body.kingpin.tileCoord &&
                'y' in response.body.kingpin.tileCoord
              )
            ) {
              return done(new Error('no coordinates'));
            }
            if (
              response.body.kingpin.frontendId !==
              `${_kingpinName}-frontend.png`
            ) {
              return done(new Error('no frontend image'));
            }
            if (
              response.body.kingpin.backendId !== `${_kingpinName}-backend.png`
            ) {
              return done(new Error('no backend image'));
            }
            try {
              const doc = await mdb.findObject(
                oneglobals('COLLECTION_KINGPINS'),
                _kingpinName,
              );
              if (doc === null) {
                return done(new Error('kingpin not found in db'));
              }
              for (const suffix of ['backend', 'frontend']) {
                const tile = await s3GW.getObject(
                  `${_kingpinName}-${suffix}.png`,
                );
                if (tile === null) {
                  return done(
                    new Error(
                      `image ${_kingpinName}-${suffix}.png not found in S3`,
                    ),
                  );
                }
              }
            }
            catch (err) {
              return done(err);
            }

            return done();
          });
      });
    });

    context('with inexistant captcha name', function () {
      it('should return a code HTTP 400', function (done) {
        api.endpoint
          .get(`${api.base_path}/admin/kingpin/zoo-de-beauval---45325432`)
          .proxy(api.proxy)
          .set('x-app-id', _admin_user.appId)
          .set('x-api-key', _admin_user.apiKey)
          .query({ firstObject: 1, nbObjects: 21 })
          .expect(400)
          .expect('Content-Type', /application\/json/)
          .expect(/{"msg":".*"}/, done);
      });
    });
  });

  describe('DEL one kingpin generated', function () {
    context('with available parameters', function () {
      it('responds with ', function (done) {
        api.endpoint
          .del(`${api.base_path}/admin/kingpin/${_kingpinName}`)
          .proxy(api.proxy)
          .set('x-app-id', _admin_user.appId)
          .set('x-api-key', _admin_user.apiKey)
          .expect(204, done);
      });
    });

    context('with inexistant captcha name', function () {
      it('should return a code HTTP 400', function (done) {
        api.endpoint
          .del(`${api.base_path}/admin/kingpin/thebadid`)
          .proxy(api.proxy)
          .set('x-app-id', _admin_user.appId)
          .set('x-api-key', _admin_user.apiKey)
          .expect(400)
          .expect('Content-Type', /application\/json/)
          .expect(/"msg":".*"/, done);
      });
    });
  });

  after(
    'delete admin tokens && delete data tests',
    async function end_admin_captcha_tests() {
      await utils.delete_user(_admin_user);
      await mdb.deleteObject(oneglobals('COLLECTION_KINGPINS'), _kingpinName);
    },
  );
});
