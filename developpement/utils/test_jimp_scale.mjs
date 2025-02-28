import fs from 'fs/promises';
import { Buffer } from 'buffer';
import Jimp from 'jimp';
import util from 'util';

import onelogs from '../../src/utils/onelogs.js';

const interpolations = [
  Jimp.RESIZE_NEAREST_NEIGHBOR,
  Jimp.RESIZE_BILINEAR,
  Jimp.RESIZE_BICUBIC,
  Jimp.RESIZE_HERMITE,
  Jimp.RESIZE_BEZIER,
];

const image = await Jimp.read('.temp/source/test.png');
let val = 1;
interpolations.forEach((interpolation) => {
  const currentImage = image.clone();
  onelogs.msg('debug', `Jimp scales / ${interpolation}`);
  currentImage.scale(2, interpolation);
  currentImage.rotate(78);
  currentImage.scale(0.5, interpolation);
  onelogs.msg('debug', 'end of scale');
  currentImage.write(`.temp/destination/test-${val++}.png`);
});
