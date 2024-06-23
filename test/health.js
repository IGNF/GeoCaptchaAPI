import request from 'supertest';

import app from '../src/app.js';

describe('HEALTH TEST SUITE', function () {
  describe('Backends available', function () {
    it('responds backends OK', function (done) {
      request(app)
        .get('/api/v1/health')
        .expect(200)
        .expect('Content-Type', /application\/json/)
        .expect(/"health":"OK"/)
        .expect(/"db":"OK"/)
        .expect(/"objects":"OK"/, done);
    });
  });
});
