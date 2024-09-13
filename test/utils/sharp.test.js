import { expect } from 'chai';
import sharp from 'sharp';
import fs from 'fs/promises';
import util from 'util';

import oneglobals from '../../src/utils/oneglobals.js';
import onelogs from '../../src/utils/onelogs.js';

function compare_pixel_to_pixel(data1, data2, diff) {
  expect(data1).to.have.own.property('info').and.not.be.undefined;
  expect(data1.info).to.have.own.property('width')
  expect(data1.info).to.have.own.property('height')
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
        r = Math.pow(Number.parseInt(data1.data[offset]) - Number.parseInt(data2.data[offset]), 2);
      }

      if (isNaN(data1.data[offset + 1]) || isNaN(data2.data[offset + 1])) {
        g = 255 * 255;
      }
      else {
        g = Math.pow(Number.parseInt(data1.data[offset + 1]) - Number.parseInt(data2.data[offset + 1]), 2);
      }

      if (isNaN(data1.data[offset + 2]) || isNaN(data2.data[offset + 2])) {
        b = 255 * 255;
      }
      else {
        b = Math.pow(Number.parseInt(data1.data[offset + 2]) - Number.parseInt(data2.data[offset + 2]), 2);
      }

      mse.r += r;
      mse.g += g;
      mse.b += b;

      if (data2.data[offset] !== undefined && !Number.isNaN(data2.data[offset])) {
        range += Math.pow(Number.parseInt(data2.data[offset]), 2);
      }
      if (data2.data[offset + 1] !== undefined && !Number.isNaN(data2.data[offset + 1])) {
        range += Math.pow(Number.parseInt(data2.data[offset + 1]), 2);
      }
      if (data2.data[offset + 2] !== undefined && !Number.isNaN(data2.data[offset + 2])) {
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

describe('UTILS / SHARP', function () {
  context('read / write tests', function () {
    it('reads PNG image, read metadata, writes PNG image', async function () {
      // reading
      const img1 = sharp('./test/fixtures/test.png');
      // metadata
      const md1 = await img1.metadata();
      expect(md1)
        .to.have.own.property('width')
        .and.to.equal(oneglobals('KINGPIN_WIDTH'));
      expect(md1)
        .to.have.own.property('height')
        .and.to.equal(oneglobals('KINGPIN_WIDTH'));
      // writing
      await img1.toFile('test-out.png');
      // re - reading
      const img2 = sharp('test-out.png');
      //comparing
      const data1 = await img1.raw().toBuffer({ resolveWithObject: true });
      const data2 = await img2.raw().toBuffer({ resolveWithObject: true });
      // pixel error
      const diff = 0;
      compare_pixel_to_pixel(data1, data2, diff);
      await fs.unlink('test-out.png');
    });

    it('rotates PNG image', async function () {
      // reading & rotating
      const img1 = sharp('./test/fixtures/test.png').rotate(30);
      // reading pre-rotated image (Graphics magick)
      // $ gm convert -background black -rotate 30 test/fixtures/test.png test/fixtures/test-rotated-30.png
      const img2 = sharp('./test/fixtures/test-rotated-30.png');
      //comparing
      const data1 = await img1.raw().toBuffer({ resolveWithObject: true });
      const data2 = await img2.raw().toBuffer({ resolveWithObject: true });
      await img1.png().toFile('test-rotated-by-sharp.png');
      const mse = mse_pixel_to_pixel(data1, data2);
      onelogs.msg('debug', `${util.inspect(mse)}`);
      if (mse.total > 0.01) {
        throw new Error('Above normalized mean squared error treshold');
      }
    });
 
   /*it('rotates PNG image without loss', async function () {
    });*/
  });
});
