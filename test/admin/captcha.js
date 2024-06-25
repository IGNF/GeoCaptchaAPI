import request from 'supertest';
import { expect, assert } from 'chai';
import { Buffer } from 'node:buffer';
import util from 'util';
import Jimp from 'jimp';

import app from '../../src/app.js';
import tokens from '../../src/utils/tokens.js';
import mdb from '../../src/backend/mdb-gw.js';
import s3GW from '../../src/backend/s3-gw.js';
import onelogs from '../../src/utils/onelogs.js';
import sessions from '../../src/captchas/sessions.js';

//onelogs.setLogLevel('debug');

const _user = {
  appId: 'admin-test',
  appKey: 'aiuryaeoiruyaerioayzroiuazyeriouazye',
  role: 'admin',
};

const _location = {
  toponym: 'Zoo de Beauval, 41110 Saint-Aignan',
  name: 'zoo-de-beauval',
};

describe('ADMIN / CAPTCHA TEST SUITE', function () {
  before(
    'generate admin tokens && delete data tests',
    async function prep_admin_captcha_tests() {
      await mdb.createObject('cusers', _user);
      await mdb.deleteObject('locations', _location.name);
    },
  );

  describe('POST one new captcha ', function () {
    context('with available parameters', function () {
      it('responds with success', function (done) {
        request(app)
          .post('/api/v1/admin/captcha')
          .set('x-app-id', _user.appId)
          .set('x-api-key', _user.appKey)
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
              return done(new Error('no name'));
            }
            if (
              response.body.kingpin.extract !== `${_location.name}-base.png`
            ) {
              return done(new Error('no base image'));
            }
            if ((await mdb.findObject('locations', _location.name)) === null) {
              return done(new Error('location not in db'));
            }
            if ((await s3GW.getObject(`${_location.name}-base.png`)) === null) {
              return done(new Error('image not in S3'));
            }
            return done();
          });
      });
    });
  });

  describe('GET captcha listing', function () {
    context('with available parameters', function () {
      it('responds with listing', function (done) {
        request(app)
          .get('/api/v1/admin/captcha')
          .set('x-app-id', _user.appId)
          .set('x-api-key', _user.appKey)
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
        request(app)
          .get('/api/v1/admin/captcha')
          .set('x-app-id', _user.appId)
          .set('x-api-key', _user.appKey)
          .query({ firstObject: 0, nbObjects: 4 })
          .expect(405)
          .expect('Content-Type', /application\/json/)
          .expect(/{"msg":".*"}/, done);
      });
    });

    context('with too big array length parameters', function () {
      it('should return a code HTTP 405', function (done) {
        request(app)
          .get('/api/v1/admin/captcha')
          .set('x-app-id', _user.appId)
          .set('x-api-key', _user.appKey)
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
        request(app)
          .get('/api/v1/admin/captcha/zoo-de-beauval')
          .set('x-app-id', _user.appId)
          .set('x-api-key', _user.appKey)
          .expect(200)
          .expect('Content-Type', /application\/json/)
          .end(async (err, response) => {
            if (err) return done(err);
            if (response.body.location.name !== 'zoo-de-beauval') {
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
              'zoo-de-beauval-base.png'
            ) {
              return done(new Error('no base image'));
            }
            if (
              (await mdb.findObject('locations', 'zoo-de-beauval')) === null
            ) {
              return done(new Error('location not in db'));
            }
            if ((await s3GW.getObject('zoo-de-beauval-base.png')) === null) {
              return done(new Error('image not in S3'));
            }
            return done();
          });
      });
    });

    context('with inexistant captcha name', function () {
      it('should return a code HTTP 404', function (done) {
        request(app)
          .get('/api/v1/admin/captcha/zoo-de-beauval---45325432')
          .set('x-app-id', _user.appId)
          .set('x-api-key', _user.appKey)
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
        request(app)
          .del('/api/v1/admin/captcha/zoo-de-beauval')
          .set('x-app-id', _user.appId)
          .set('x-api-key', _user.appKey)
          .expect(204, done);
      });
    });

    context('with inexistant captcha name', function () {
      it('should return a code HTTP 404', function (done) {
        request(app)
          .del(`/api/v1/admin/captcha/thebadid`)
          .set('x-app-id', _user.appId)
          .set('x-api-key', _user.appKey)
          .expect(404)
          .expect('Content-Type', /application\/json/)
          .expect(/"msg":".*"/, done);
      });
    });
  });
});
