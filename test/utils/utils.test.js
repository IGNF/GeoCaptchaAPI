import { expect } from 'chai';

describe('UTILS / ONE GLOBALS', function () {
  context('test globals', function () {
    let config = {};
    before('stubbing', function () {
      config['key1'] = 'value1';
      config['key2'] = 'value2';
      Object.freeze(config);
    });

    it('add global responds with error', async function () {
      expect(() => {
        config['key3'] = 'value3';
      }).to.throw(/Cannot add property key3/);
    });

    it('modify global responds with error', async function () {
      expect(() => {
        config['key1'] = 'value4';
      }).to.throw(/Cannot assign to read only property 'key1'/);
    });

    it('delete global responds with error', async function () {
      expect(() => {
        delete config.key1;
      }).to.throw(/Cannot delete property 'key1'/);
    });
  });
});
