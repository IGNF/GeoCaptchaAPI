import { expect } from 'chai';
import sharp from 'sharp';
import fs from 'fs/promises';
import util from 'util';

import oneglobals from '../../src/utils/oneglobals.js';
import onelogs from '../../src/utils/onelogs.js';

import dst from './colorimetry_mse.js';

describe('UTILS / SHARP', function () {
  context('read / write tests', function () {
    it('reads PNG image, read metadata, writes PNG image', async function () {
      // reading
      const img1 = sharp('./test/fixtures/test.png');
      // metadata
      const md1 = await img1.metadata();
      expect(md1)
        .to.have.own.property('width')
        .and.to.equal(oneglobals.get('KINGPIN_WIDTH'));
      expect(md1)
        .to.have.own.property('height')
        .and.to.equal(oneglobals.get('KINGPIN_WIDTH'));
      // writing
      await img1.toFile('test-out.png');
      // re - reading
      const img2 = sharp('test-out.png');
      //comparing
      const data1 = await img1.raw().toBuffer({ resolveWithObject: true });
      const data2 = await img2.raw().toBuffer({ resolveWithObject: true });
      // pixel error
      const diff = 0;
      dst.compare_pixel_to_pixel(data1, data2, diff);
      await fs.unlink('test-out.png');
    });

    it('detects colorimetry differences', async function () {
      const img1 = sharp('./test/fixtures/10725-37000-backend.png');
      const img2 = sharp('./test/fixtures/10725-37000-frontend.png');
      const data1 = await img1.raw().toBuffer({ resolveWithObject: true });
      const data2 = await img2.raw().toBuffer({ resolveWithObject: true });
      const mae = dst.mae_pixel_to_pixel(data1, data2);
      onelogs.msg('debug', `${util.inspect(mae)}`);
      if (mae.nmae <= 0.02) {
        throw new Error(
          'no detection of normalized mean squared error treshold for 2 differents images',
        );
      }
    });

    it('rotates PNG image', async function () {
      // reading & rotating
      const img1 = sharp('./test/fixtures/test.png').rotate(30);
      await img1.png().toFile('.temp/test-rotated-by-sharp.png');
      // reading pre-rotated image (Graphics magick)
      // $ gm convert -background black -rotate 30 test/fixtures/test.png test/fixtures/test-rotated-30.png
      const img2 = sharp('./test/fixtures/test-rotated-30.png');
      //comparing
      const data1 = await img1.raw().toBuffer({ resolveWithObject: true });
      const data2 = await img2.raw().toBuffer({ resolveWithObject: true });
      const mae = dst.mae_pixel_to_pixel(data1, data2);
      onelogs.msg('debug', `${util.inspect(mae)}`);
      if (mae.nmae > 0.02) {
        throw new Error('Above normalized mean squared error treshold');
      }
    });

    it('extracts / crops images', async function () {
      // reading & rotating
      const img1 = sharp('./test/fixtures/test.png').extract({
        left: 20,
        top: 30,
        width: 100,
        height: 200,
      });
      // reading pre-cropped image
      // $ gm convert -crop 100x200+20+30 test/fixtures/test.png test/fixtures/test-cropped.png
      const img2 = sharp('./test/fixtures/test-cropped.png');
      // comparing
      const data1 = await img1.raw().toBuffer({ resolveWithObject: true });
      const data2 = await img2.raw().toBuffer({ resolveWithObject: true });
      // pixel error
      const diff = 0;
      dst.compare_pixel_to_pixel(data1, data2, diff);
    });

    it('composes images with circle mask', async function () {
      // circle mask :
      // $ gm convert -size 361x361 xc:None -fill Black -draw "circle 150,150 200,150" -operator matte negate 1 test/fixtures/circle.png
      // over circle mask :
      // $ gm convert -size 361x361 xc:None -fill Black -draw "circle 150,150 200,150" test/fixtures/over-circle.png

      // pre-composed image
      // $ gm composite -compose in test/fixtures/10725-37000-frontend.png test/fixtures/over-circle.png bb.png
      // $ gm composite -compose in test/fixtures/10725-37000-backend.png test/fixtures/circle.png ff.png
      // $ gm composite ff.png bb.png test/fixtures/10725-37000-composite.png

      // composing backgound image with circle exclusion
      const backgroundImage = sharp(
        './test/fixtures/10725-37000-backend.png',
      ).composite([
        {
          input: 'test/fixtures/circle.png',
          blend: 'dest-in',
        },
      ]);

      // composing front image inside cercle
      const frontBuffer = await sharp(
        './test/fixtures/10725-37000-frontend.png',
      )
        .composite([{ input: 'test/fixtures/circle.png', blend: 'dest-out' }])
        .toBuffer();

      // composing sprite
      const img1 = backgroundImage.composite([
        {
          input: frontBuffer,
          blend: 'atop',
        },
      ]);

      // reading pre-composed image (GraphicsMagick)
      const img2 = sharp('./test/fixtures/10725-37000-composite.png');

      // comparing
      const data1 = await img1.raw().toBuffer({ resolveWithObject: true });
      const data2 = await img2.raw().toBuffer({ resolveWithObject: true });
      const mae = dst.mae_pixel_to_pixel(data1, data2);
      onelogs.msg('debug', `MAE : ${util.inspect(mae)}`);
      if (mae.nmae > 0.02) {
        throw new Error('Above normalized mean squared error treshold');
      }
    });
  });
});
