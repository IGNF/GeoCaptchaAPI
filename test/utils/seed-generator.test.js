import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { createRng } from '../../src/jobs/seed/prng.js';
import { generate, isKingpinSuccess, isQuizSuccess } from '../../src/jobs/seed/generator.js';

const KINGPINS = [
  { name: 'k1', backendId: 'b1', frontendId: 'f1' },
  { name: 'k2', backendId: 'b2', frontendId: 'f2' },
];
const END = new Date('2026-01-01T00:00:00Z');
const run = (overrides = {}) =>
  generate({
    seed: 42,
    volumes: { sessions: 300 },
    kingpins: KINGPINS,
    endDate: END,
    ...overrides,
  });

describe('SEED GENERATOR TEST SUITE', function () {
  it('should produce the same JSON for the same seed', function () {
    assert.equal(JSON.stringify(run()), JSON.stringify(run()));
  });

  it('should produce different data for a different seed', function () {
    assert.notEqual(JSON.stringify(run()), JSON.stringify(run({ seed: 43 })));
  });

  it('should draw reproducible numbers from the PRNG', function () {
    const a = createRng(7);
    const b = createRng(7);
    const draws = Array.from({ length: 5 }, () => a.next());
    assert.deepEqual(
      draws,
      Array.from({ length: 5 }, () => b.next()),
    );
    assert.ok(draws.every((d) => d >= 0 && d < 1));
  });

  it('should not import mongoose or use Math.random', function () {
    ['generator', 'prng', 'profiles'].forEach((name) => {
      const source = readFileSync(new URL(`../../src/jobs/seed/${name}.js`, import.meta.url), 'utf8');
      assert.doesNotMatch(source, /from 'mongoose'|Math\.random/);
    });
  });

  it('should return visits sorted by begin and inside the time window', function () {
    const visits = run();
    assert.equal(visits.length, 300);
    visits.forEach((visit, i) => {
      assert.equal(visit.index, i);
      assert.ok(visit.begin <= END.getTime());
      if (i > 0) {
        assert.ok(visit.begin >= visits[i - 1].begin);
      }
    });
  });

  it('should apply the kingpin and quiz success models to every attempt', function () {
    run().forEach((visit) => {
      visit.attempts.forEach((attempt) => {
        if (visit.type === 'kingpin') {
          assert.ok(visit.challenge.angle >= 20 && visit.challenge.angle <= 340);
          assert.equal(attempt.correct, isKingpinSuccess(visit.challenge.angle, attempt.answer));
        }
        else {
          assert.equal(attempt.correct, isQuizSuccess(visit.challenge.response, attempt.answer));
        }
      });
    });
  });

  it('should only evaluate the first attempt and fail on a filled honeypot', function () {
    run().forEach((visit) => {
      if (visit.abandoned) {
        assert.deepEqual(visit.attempts, []);
        assert.equal(visit.success, false);
        return;
      }
      const [first] = visit.attempts;
      assert.equal(visit.success, first.correct && !first.honeypotFilled);
    });
  });

  it('should return no visit for the empty scenario', function () {
    assert.deepEqual(run({ scenario: 'empty' }), []);
  });

  it('should reject an unknown scenario, a missing endDate and missing kingpins', function () {
    assert.throws(() => run({ scenario: 'x' }), /scénario inconnu/);
    assert.throws(() => run({ endDate: undefined }), /endDate/);
    assert.throws(() => run({ kingpins: [] }), /kingpin/);
  });
});
