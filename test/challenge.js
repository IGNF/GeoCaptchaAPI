import request from 'supertest';

import onelogs from '../src/utils/onelogs.js';
import app from '../src/app.js';

describe('GET challenge', function () {
  context('with type == kingpin', function () {
    it('should return a challenge ID', function (done) {
      request(app)
        .get('/api/v1/challenge')
        .query({ type: 'kingpin' })
        .expect('Content-Type', /json/)
        .expect(200)
        .end(function (err, res) {
          onelogs.msg('debug', res.challengeId);
          if (err) return done(err);
          return done();
        });
    });
  });
});

