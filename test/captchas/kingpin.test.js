import { expect } from 'chai';
import sharp from 'sharp';
import fs from 'node:fs';
import util from 'util';

import oneglobals from '../../src/utils/oneglobals.js';
import onelogs from '../../src/utils/onelogs.js';

import kingpin from '../../src/captchas/kingpin.js';

function compare_pixel_to_pixel(data1, data2, diff) {
  onelogs.msg('debug', 'function compare_pixel_to_pixel');
  expect(data1).to.have.own.property('info').and.not.be.undefined;
  expect(data1.info).to.have.own.property('width');
  expect(data1.info).to.have.own.property('height');
  expect(data2.info)
    .to.have.own.property('width')
    .and.to.equal(data1.info.width).and.not.be.undefined;
  expect(data2.info)
    .to.have.own.property('height')
    .and.to.equal(data1.info.height).and.not.be.undefined;
  expect(data1.info)
    .to.have.own.property('height')
    .and.to.equal(data1.info.height).and.not.be.undefined;
  expect(data1.info).to.have.own.property('channels');
  const channels = data1.info.channels;
  const width = data1.info.width;
  const height = data1.info.height;
  for (let col = 0; col < width; col++) {
    for (let row = 0; row < height; row++) {
      const offset = channels * (width * col + row);
      expect(Math.abs(data1.data[offset] - data2.data[offset])).to.be.most(diff)
        .and.not.be.undefined;
      expect(
        Math.abs(data1.data[offset + 1] - data2.data[offset + 1]),
      ).to.be.most(diff).and.not.be.undefined;
      expect(
        Math.abs(data1.data[offset + 2] - data2.data[offset + 2]),
      ).to.be.most(diff).and.not.be.undefined;
    }
  }
}

function mse_pixel_to_pixel(data1, data2) {
  onelogs.msg('debug', 'function mse_pixel_to_pixel');
  expect(data1).to.have.own.property('info').and.not.be.undefined;
  expect(data1.info).to.have.own.property('width');
  expect(data1.info).to.have.own.property('height');
  expect(data2.info)
    .to.have.own.property('width')
    .and.to.equal(data1.info.width).and.not.be.undefined;
  expect(data2.info)
    .to.have.own.property('height')
    .and.to.equal(data1.info.height).and.not.be.undefined;
  expect(data1.info)
    .to.have.own.property('height')
    .and.to.equal(data1.info.height).and.not.be.undefined;
  expect(data1.info).to.have.own.property('channels');
  const channels = data1.info.channels;
  const width = data1.info.width;
  const height = data1.info.height;
  onelogs.msg(
    'debug',
    `image features : ${channels} channels, [${width}, ${height}]`,
  );
  // Mean squared error
  const mse = { r: 0, g: 0, b: 0, total: 0n, range: 0n };
  for (let col = 0; col < width; col++) {
    for (let row = 0; row < height; row++) {
      const offset = channels * (width * col + row);
      let r = 0;
      let g = 0;
      let b = 0;
      let range = 0;

      //onelogs.msg('debug', `${offset} : ${data1.data[offset]} <=> ${data2.data[offset]}`);

      if (isNaN(data1.data[offset]) || isNaN(data2.data[offset])) {
        r = 255 * 255;
      }
      else {
        r = Math.pow(
          Number.parseInt(data1.data[offset]) -
            Number.parseInt(data2.data[offset]),
          2,
        );
      }

      if (isNaN(data1.data[offset + 1]) || isNaN(data2.data[offset + 1])) {
        g = 255 * 255;
      }
      else {
        g = Math.pow(
          Number.parseInt(data1.data[offset + 1]) -
            Number.parseInt(data2.data[offset + 1]),
          2,
        );
      }

      if (isNaN(data1.data[offset + 2]) || isNaN(data2.data[offset + 2])) {
        b = 255 * 255;
      }
      else {
        b = Math.pow(
          Number.parseInt(data1.data[offset + 2]) -
            Number.parseInt(data2.data[offset + 2]),
          2,
        );
      }

      mse.r += r;
      mse.g += g;
      mse.b += b;

      if (
        data2.data[offset] !== undefined &&
        !Number.isNaN(data2.data[offset])
      ) {
        range += Math.pow(Number.parseInt(data2.data[offset]), 2);
      }
      if (
        data2.data[offset + 1] !== undefined &&
        !Number.isNaN(data2.data[offset + 1])
      ) {
        range += Math.pow(Number.parseInt(data2.data[offset + 1]), 2);
      }
      if (
        data2.data[offset + 2] !== undefined &&
        !Number.isNaN(data2.data[offset + 2])
      ) {
        range += Math.pow(Number.parseInt(data2.data[offset + 2]), 2);
      }

      mse.total += BigInt(r + g + b);
      mse.range += BigInt(range);
    }
  }
  mse.r = mse.r / (width * height);
  mse.g = mse.g / (width * height);
  mse.b = mse.b / (width * height);
  mse.total = Number.parseFloat(mse.total) / Number.parseFloat(mse.range);

  return mse;
}

describe('CAPTCHAS / KINGPIN / IMAGES', function () {
  context('mkbaseImage', function () {
    it('reads WMTS Tiles, make composition', async function () {
      const refBackendBuffer = await sharp(
        './test/fixtures/tiles/PLAN-TEST-SETE--bandenoire.png',
      )
        .raw()
        .toBuffer({ resolveWithObject: true });

      /*const refFrontendBuffer = await sharp(
        './test/fixtures/tiles/ORTHO-TEST-SETE--bandenoire.png',
      )
        .raw()
        .toBuffer({ resolveWithObject: true });*/

      const [backendBuffer, frontendBuffer] = await kingpin.mkBaseImage(
        [66877, 47961],
        17,
        'ortho',
      );

      const folderName = '.temp';
      if (!fs.existsSync(folderName)) {
        fs.mkdirSync(folderName);
      }

      await refBackendBuffer
        .png({ palette: true, quality: 50 })
        .toFile(`${folderName}/ref-backend-sete.png`);

      await sharp(backendBuffer)
        .png({ palette: true, quality: 50 })
        .toFile(`${folderName}/backend-sete.png`);
      //await sharp(frontendBuffer).toFile(`${folderName}/frontend-sete.png`);

      const backend = await sharp(`${folderName}/backend-sete.png`)
        .raw()
        .toBuffer({ resolveWithObject: true });

      /*const frontend = await sharp(`${folderName}/backend-sete.png`)
        .raw()
        .toBuffer({ resolveWithObject: true });*/

      let mse = mse_pixel_to_pixel(refBackendBuffer, backend);
      onelogs.msg('debug', `backend : ${util.inspect(mse)}`);
      if (Number.parseFloat(mse.total) >= 0.01) {
        throw new Error('Above normalized mean squared error treshold');
      }
      /*let mse = mse_pixel_to_pixel(refFrontendBuffer, frontend);
      onelogs.msg('debug', `frontend : ${util.inspect(mse)}`);
      if (Number.parseFloat(mse.total) >= 0.01) {
        throw new Error(
          'no detection of normalized mean squared error treshold for 2 differents images',
        );
      }*/
    });
  });
});
