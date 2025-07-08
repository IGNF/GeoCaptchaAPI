import { expect } from 'chai';
import referers from '../fixtures/referers.js';
import cleanReferer from '../../src/utils/cleanreferer.js';
import onelogs from '../../src/utils/onelogs.js';

describe('UTILS / clean referers', function () {
  context('test referers', function () {
    it('responds with fqdn with authorized referer', async function () {
      for (const [key, value] of Object.entries(referers.valids)) {
        onelogs.msg('debug', { msg: `testing referer ${key}` });
        expect(cleanReferer(key)).to.eql(value);
      }
    });
  });
});
