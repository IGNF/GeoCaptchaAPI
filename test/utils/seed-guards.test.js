import assert from 'node:assert/strict';

import { checkTarget, isConfirmed, resolveCollections } from '../../src/jobs/seed/guards.js';
import { main, parseCli } from '../../src/jobs/seed/cli.js';

const sink = () => ({
  out: '',
  write(s) {
    this.out += s;
  },
});

const runMain = async (argv, env, answer) => {
  const stdout = sink();
  const stderr = sink();
  let written = false;
  let asked = false;
  const code = await main({
    argv,
    env,
    stdout,
    stderr,
    confirm: async () => {
      asked = true;
      return answer;
    },
    run: async () => {
      written = true;
    },
  });
  return { code, written, asked, stderr: stderr.out };
};

describe('SEED GUARDS TEST SUITE', function () {
  describe('checkTarget', function () {
    it('should accept local hosts and docker services', function () {
      ['127.0.0.1', 'localhost', 'mongo'].forEach((host) => {
        assert.equal(checkTarget({ MDB_DATABASE_SERVER: host }).ok, true);
      });
      assert.equal(checkTarget({}).ok, true);
    });

    it('should refuse a remote host', function () {
      const res = checkTarget({ MDB_DATABASE_SERVER: 'db.example.com' });
      assert.equal(res.ok, false);
      assert.match(res.reasons[0], /db\.example\.com/);
    });

    it('should refuse NODE_ENV=production and cluster connection', function () {
      const res = checkTarget({ NODE_ENV: 'production', MDB_CLUSTER_CONNECTION: 'true' });
      assert.equal(res.ok, false);
      assert.equal(res.reasons.length, 2);
    });
  });

  describe('resolveCollections', function () {
    it('should default to sessions and cusers', function () {
      assert.deepEqual(resolveCollections(), ['sessions', 'cusers']);
    });

    it('should accept explicit collections and reject unknown ones', function () {
      assert.deepEqual(resolveCollections('kingpin'), ['kingpin']);
      assert.throws(() => resolveCollections('admin'), /inconnue/);
    });
  });

  describe('confirmation', function () {
    it('should confirm only on "oui"', function () {
      assert.equal(isConfirmed(' Oui '), true);
      ['', 'non', 'o', 'yes', undefined].forEach((a) => assert.equal(isConfirmed(a), false));
    });
  });

  describe('parseCli', function () {
    it('should parse options and reject bad values', function () {
      const plan = parseCli(['--scenario', 'empty', '--sessions', '5', '--cusers', '2', '--seed', '7', '--yes']);
      assert.deepEqual(plan, {
        scenario: 'empty',
        sessions: 5,
        cusers: 2,
        seed: 7,
        collections: ['sessions', 'cusers'],
        yes: true,
      });
      assert.throws(() => parseCli(['--scenario', 'x']), /scénario/);
      assert.throws(() => parseCli(['--sessions', '-1']));
      assert.throws(() => parseCli(['--seed', '9007199254740993']), /inférieur/);
      assert.throws(() => parseCli(['--cusers', '9'.repeat(400)]), /inférieur/);
    });
  });

  describe('main', function () {
    it('should fail before any write on a remote host, even with --yes', async function () {
      const res = await runMain(['--yes'], { MDB_DATABASE_SERVER: 'prod.example.com' });
      assert.equal(res.code, 1);
      assert.equal(res.written, false);
      assert.equal(res.asked, false);
    });

    it('should fail before any write when NODE_ENV=production', async function () {
      const res = await runMain(['--yes'], { NODE_ENV: 'production' });
      assert.equal(res.code, 1);
      assert.equal(res.written, false);
    });

    it('should cancel without writing when the answer is not "oui"', async function () {
      const res = await runMain([], {}, 'non');
      assert.equal(res.code, 1);
      assert.equal(res.asked, true);
      assert.equal(res.written, false);
    });

    it('should write after "oui", or directly with --yes', async function () {
      const confirmed = await runMain([], {}, 'oui');
      assert.equal(confirmed.written, true);
      const forced = await runMain(['--yes'], {});
      assert.equal(forced.asked, false);
      assert.equal(forced.written, true);
      assert.equal(forced.code, 0);
    });
  });
});
