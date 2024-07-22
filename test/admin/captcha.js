import api from '../api.js';

import utils from '../utils.js';
import s3GW from '../../src/backend/s3-gw.js';
import mdb from '../../src/backend/mdb-gw.js';

const _admin_user = {
  appId: 'admin-test',
  apiKey: 'aiuryaeoiruyaerioayzroiuazyeriouazye',
  role: 'admin',
};

const _location = {
  toponym: 'Zoo de Beauval, 41110 Saint-Aignan',
  name: 'zoo-de-beauval--test',
};

const _bad_location_1 = {}

const _bad_location_2 = {
  toponym: '',
  name: '',
}

describe('ADMIN / CAPTCHA TEST SUITE', function () {
  before(
    'generate admin tokens && delete data tests',
    async function prep_admin_captcha_tests() {
      await utils.create_user(_admin_user);
      await mdb.deleteObject('locations', _location.name);
    },
  );

  describe('POST one new captcha ', function () {
    context('with available parameters', function () {
      it('responds with success', function (done) {
        api.endpoint
          .post(`${api.base_path}/admin/captcha`)
          .proxy(api.proxy)
          .set('x-app-id', _admin_user.appId)
          .set('x-api-key', _admin_user.apiKey)
          .send(_location)
          .expect(201)
          .end(async (err, response) => {
            if (err) return done(err);
            if (response.body.name !== _location.name) {
              return done(new Error('no name'));
            }
            if (
              !(
                'x' in response.body.coordinates &&
                'y' in response.body.coordinates
              )
            ) {
              return done(new Error('no coordinates'));
            }
            if (
              response.body.kingpin.extract !== `${_location.name}-base.png`
            ) {
              return done(new Error('no base image'));
            }
            if ((await mdb.findObject('locations', _location.name)) === null) {
              return done(new Error('no location created in db'));
            }
            if ((await s3GW.getObject(`${_location.name}-base.png`)) === null) {
              return done(new Error('no image uploaded in S3'));
            }
            return done();
          });
      });
    });

    context('with no parameters', function () {
      it('responds with error', function (done) {
        api.endpoint
          .post(`${api.base_path}/admin/captcha`)
          .proxy(api.proxy)
          .set('x-app-id', _admin_user.appId)
          .set('x-api-key', _admin_user.apiKey)
          .send(_bad_location_1)
          .expect(403, done);
        });
    });

    context('with empty parameters', function () {
      it('responds with error', function (done) {
        api.endpoint
          .post(`${api.base_path}/admin/captcha`)
          .proxy(api.proxy)
          .set('x-app-id', _admin_user.appId)
          .set('x-api-key', _admin_user.apiKey)
          .send(_bad_location_2)
          .expect(403, done);
        });
    });
  });

  describe('GET captcha listing', function () {
    context('with available parameters', function () {
      it('responds with listing', function (done) {
        api.endpoint
          .get(`${api.base_path}/admin/captcha`)
          .proxy(api.proxy)
          .set('x-app-id', _admin_user.appId)
          .set('x-api-key', _admin_user.apiKey)
          .query({ firstObject: 1, nbObjects: 1 })
          .expect(200)
          .expect('Content-Type', /application\/json/)
          .expect(/"nbObjects":1/)
          .end((err, response) => {
            if (err) return done(err);
            if (response.body.captcha.length !== 1) {
              return done(new Error('incomplete captcha Array'));
            }
            if (!('extract' in response.body.captcha[0].kingpin)) {
              return done(new Error('captchas syntax error'));
            }

            return done();
          });
      });
    });

    context('with 0 sized array parameters', function () {
      it('should return a code HTTP 405', function (done) {
        api.endpoint
          .get(`${api.base_path}/admin/captcha`)
          .proxy(api.proxy)
          .set('x-app-id', _admin_user.appId)
          .set('x-api-key', _admin_user.apiKey)
          .query({ firstObject: 0, nbObjects: 4 })
          .expect(405)
          .expect('Content-Type', /application\/json/)
          .expect(/{"msg":".*"}/, done);
      });
    });

    context('with too big array length parameters', function () {
      it('should return a code HTTP 405', function (done) {
        api.endpoint
          .get(`${api.base_path}/admin/captcha`)
          .proxy(api.proxy)
          .set('x-app-id', _admin_user.appId)
          .set('x-api-key', _admin_user.apiKey)
          .query({ firstObject: 1, nbObjects: 21 })
          .expect(405)
          .expect('Content-Type', /application\/json/)
          .expect(/{"msg":".*"}/, done);
      });
    });
  });

  describe('GET one captcha generated', function () {
    context('with available parameters', function () {
      it('responds with success', function (done) {
        api.endpoint
          .get(`${api.base_path}/admin/captcha/${_location.name}`)
          .proxy(api.proxy)
          .set('x-app-id', _admin_user.appId)
          .set('x-api-key', _admin_user.apiKey)
          .expect(200)
          .expect('Content-Type', /application\/json/)
          .end(async (err, response) => {
            if (err) return done(err);
            if (response.body.location.name !== _location.name) {
              return done(new Error('no name'));
            }
            if (
              !(
                'x' in response.body.location.coordinates &&
                'y' in response.body.location.coordinates
              )
            ) {
              return done(new Error('no coordinates'));
            }
            if (
              response.body.location.kingpin.extract !==
              `${_location.name}-base.png`
            ) {
              return done(new Error('no base image'));
            }
            try {
              const doc = await mdb.findObject('locations', _location.name)
              if (doc === null) {
                return done(new Error('location not found in db'));
              }
              const tile = await s3GW.getObject(`${_location.name}-base.png`)
              if (tile === null) {
                return done(new Error('image not found in S3'));
              }
            }
            catch(err) {
              return done(err);
            }
            return done();
          });
      });
    });

    context('with inexistant captcha name', function () {
      it('should return a code HTTP 404', function (done) {
        api.endpoint
          .get(`${api.base_path}/admin/captcha/zoo-de-beauval---45325432`)
          .proxy(api.proxy)
          .set('x-app-id', _admin_user.appId)
          .set('x-api-key', _admin_user.apiKey)
          .query({ firstObject: 1, nbObjects: 21 })
          .expect(404)
          .expect('Content-Type', /application\/json/)
          .expect(/{"msg":".*"}/, done);
      });
    });
  });

  describe('DEL one captcha generated', function () {
    context('with available parameters', function () {
      it('responds with ', function (done) {
        api.endpoint
          .del(`${api.base_path}/admin/captcha/${_location.name}`)
          .proxy(api.proxy)
          .set('x-app-id', _admin_user.appId)
          .set('x-api-key', _admin_user.apiKey)
          .expect(204, done);
      });
    });

    context('with inexistant captcha name', function () {
      it('should return a code HTTP 404', function (done) {
        api.endpoint
          .del(`${api.base_path}/admin/captcha/thebadid`)
          .proxy(api.proxy)
          .set('x-app-id', _admin_user.appId)
          .set('x-api-key', _admin_user.apiKey)
          .expect(404)
          .expect('Content-Type', /application\/json/)
          .expect(/"msg":".*"/, done);
      });
    });
  });
  after(
    'delete admin tokens && delete data tests',
    async function end_admin_captcha_tests() {
      await utils.delete_user(_admin_user);
      await mdb.deleteObject('locations', _location.name);
    },
  );
});
