import { expect } from 'chai';
import referers from '../fixtures/referers.js';
import diverse from '../../src/utils/diverse.js';
import onelogs from '../../src/utils/onelogs.js';

describe('UTILS / clean referers', function () {
  context('test referers', function () {
    it('responds with fqdn with authorized referer', async function () {
      for (const [key, value] of Object.entries(referers.valids)) {
        onelogs.msg('debug', `testing referer ${key}`);
        expect(diverse.cleanReferer(key)).to.eql(value);
      }
    });

    it('responds with empty string with unauthorized referer', async function () {
      referers.invalids.forEach((elem) => {
        onelogs.msg('debug', `testing referer ${elem}`);
        expect(diverse.cleanReferer(elem)).to.be.empty;
      });
    });
  });
});
