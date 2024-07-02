import fs from 'fs/promises';
import { Buffer } from 'buffer';
import Jimp from 'jimp';
import util from 'util';
import imagemin from 'imagemin';
import imageminPngquant from 'imagemin-pngquant';

import onelogs from '../../src/utils/onelogs.js';

const speeds = [1, 4, 7, 10, 11];

const asyncs = await Promise.allSettled([
  tile1Promise,
  tile2Promise,
  tile3Promise,
  tile4Promise,
]);
onelogs.msg('debug', 'WMTS passed');

asyncs.forEach((tileResult) => {
  if (tileResult.status === 'fulfilled') {
    tiles.push(tileResult.value);
  }
  else {
    onelogs.msg('error', tileResult.reason);
  }
});

speeds.forEach(async (speed) => {
  const image = await Jimp.read('.temp/source/test.png');
  onelogs.msg('debug', `Jimp minify / speed : ${speed}`);
  try {
    const bufferTemp = await image.getBufferAsync(Jimp.MIME_PNG);
    const buffer = await imagemin.buffer(bufferTemp, {
      plugins: [
        imageminPngquant({
          quality: [0.6, 0.8],
          speed: speed,
        }),
      ],
    });
    onelogs.msg('debug', 'Jimp instance minified');
    fs.writeFile(`.temp/destination/test-speed-${speed}.png`, buffer);
  }
  catch (error) {
    onelogs.msg('error', `error writing image to buffer: ${error}`);
    return null;
  }
});
