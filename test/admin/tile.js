import request from 'supertest';
import { expect, assert } from 'chai';
import { Buffer } from 'node:buffer';
import util from 'util';
import Jimp from 'jimp';
import fs from 'fs/promises';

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

describe('ADMIN / TILE TEST SUITE', function () {
  before(
    'generate admin tokens && create data tests',
    async function prep_admin_captcha_tests() {
      await mdb.createObject('cusers', _user);
      await mdb.deleteObject('locations', _location.name);
      const buffer = await fs.readFile('.temp/source/test.png');
      await s3GW.putObject('test.png', buffer);
    },
  );

  describe('GET one tile generated', function () {
    context('with available parameters', function () {
      it('responds with success', function (done) {
        request(app)
          .get('/api/v1/admin/tile/test.png')
          .set('x-app-id', _user.appId)
          .set('x-api-key', _user.appKey)
          .expect(200)
          .expect('Content-Type', /image\/png/)
          .end(async (err, response) => {
            if (err) return done(err);
            let extractedImage = null;
            try {
              const buffer = response.body;
              extractedImage = await Jimp.read(buffer);
            }
            catch (error) {
              return done(error);
            }
            if (
              extractedImage.getWidth() != 361 ||
              extractedImage.getHeight() != 361
            ) {
              return done(new Error('Image available but not well sized'));
            }
            return done();
          });
      });
    });
  });

  describe('DEL one captcha generated', function () {
    context('with available parameters', function () {
      it('responds with ', function (done) {
        request(app)
          .del('/api/v1/admin/tile/test.png')
          .set('x-app-id', _user.appId)
          .set('x-api-key', _user.appKey)
          .expect(204, done);
      });
    });
  });
});
