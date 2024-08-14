import api from '../api.js';

import { expect } from 'chai';

import oneglobals from '../../src/utils/oneglobals.js';

const API_URL = `${oneglobals('TEST_ENDPOINT')}${oneglobals('TEST_BASE_URL')}`;

//import onelogs from '../../src/utils/onelogs.js';

describe('UI TEST SUITE', function () {
  describe('Web interface available', function () {
    it('responds Démo GéoCaptcha !', async function () {
      await api.endpoint
        .get(`${api.base_path}/`)
        .expect(200)
        .expect('Content-Type', /text\/html/)
        .expect(/<title>GéoCaptcha - Démo<\/title>/);
    });
  });

  describe('Web interface redirection available', function () {
    it('responds HTTP redirect Démo GéoCaptcha !', async function () {
      await api.endpoint
        .get(`${api.base_path}`)
        .expect(301)
        .expect('Content-Type', /text\/html/)
        .expect(/href="\/api\/v1\//);
    });
  });

  describe('Javascript library available', function () {
    it('responds lib.js !', async function () {
      await api.endpoint
        .get(`${api.base_path}/lib.js`)
        .expect(200)
        .expect('Content-Type', /application\/javascript/)
        .expect((response) => {
          expect(response.text).to.includes(API_URL);
        });
    });
  });
});
