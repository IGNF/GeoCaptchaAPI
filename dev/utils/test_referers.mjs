import cleanReferer from '../../src/utils/cleanreferer.js';
import referers from '../../test/fixtures/referers.js';
import onelogs from '../../src/utils/onelogs.js';

for (const [key, value] of Object.entries(referers.valids)) {
  onelogs.msg(
    'debug',
    `testing referer ${key}, expected: ${value}, obtained: ${cleanReferer(key)}`,
  );
}
