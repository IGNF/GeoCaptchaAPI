import api from '../api.js';

import sharp from 'sharp';
import fs from 'fs/promises';

import mdb from '../../src/backend/mdb-gw.js';
import s3GW from '../../src/backend/s3-gw.js';

const _admin_user = {
  appId: 'admin-test',
  apiKey: 'aiuryaeoiruyaerioayzroiuazyeriouazye',
  role: 'admin',
};

describe('ADMIN / TILE TEST SUITE', function () {
  before(
    'generate admin tokens && create data tests',
    async function prep_admin_captcha_tests() {
      await mdb.createObject('cusers', _admin_user);
      const buffer = await fs.readFile('./test/data_tests/test.png');
      await s3GW.putObject('test.png', buffer);
    },
  );

  describe('GET one tile generated', function () {
    context('with available parameters', function () {
      it('responds with success', function (done) {
        api.endpoint
          .get(`${api.base_path}/admin/tile/test.png`)
          .proxy(api.proxy)
          .set('x-app-id', _admin_user.appId)
          .set('x-api-key', _admin_user.apiKey)
          .expect(200)
          .expect('Content-Type', /image\/png/)
          .end(async (err, response) => {
            if (err) return done(err);
            let md = null;
            try {
              const buffer = response.body;
              md = await sharp(buffer).metadata();
            }
            catch (error) {
              return done(error);
            }
            if (
              md.width != 361 ||
              md.height != 361
            ) {
              return done(new Error('Image available but not well sized'));
            }
            return done();
          });
      });
    });
  });

  describe('DEL one tile generated', function () {
    context('with available parameters', function () {
      it('responds with ', function (done) {
        api.endpoint
          .del(`${api.base_path}/admin/tile/test.png`)
          .proxy(api.proxy)
          .set('x-app-id', _admin_user.appId)
          .set('x-api-key', _admin_user.apiKey)
          .expect(204, done);
      });
    });

    context('with unavailable parameters', function () {
      it('responds with ', function (done) {
        api.endpoint
          .del(`${api.base_path}/admin/tile/toto.png`)
          .proxy(api.proxy)
          .set('x-app-id', _admin_user.appId)
          .set('x-api-key', _admin_user.apiKey)
          .expect(204, done);
      });
    });

    context('with no available token', function () {
      it('responds with ', function (done) {
        api.endpoint
          .del(`${api.base_path}/admin/tile/toto.png`)
          .proxy(api.proxy)
          .expect(403, done);
      });
    });

  });
});
