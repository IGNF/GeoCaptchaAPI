import imagemin from 'imagemin';
import imageminPngquant from 'imagemin-pngquant';
import fs from 'fs/promises';
import { Buffer } from 'buffer';
import Jimp from 'jimp';
import util from 'util';
import sharp from 'sharp';

import s3GW from '../../src/backend/s3-gw.js';
import onelogs from '../../src/utils/onelogs.js';

{
  onelogs.msg('info', 'imagemin / files');

  const files = await imagemin(['.temp/source/test.png'], {
    destination: '.temp/destination',
    plugins: [
      imageminPngquant({
        quality: [0.6, 0.8],
      }),
    ],
  });

  onelogs.msg('info', util.inspect(files));
  //=> [{data: <Uint8Array 89 50 4e …>, destinationPath: 'build/images/foo.jpg'}, …]
}

{
  onelogs.msg('info', 'imagemin / buffer');

  const buffer = await fs.readFile('.temp/source/test.png');

  const data = await imagemin.buffer(buffer, {
    plugins: [
      imageminPngquant({
        quality: [0.6, 0.8],
      }),
    ],
  });

  onelogs.msg('info', util.inspect(data));
}

{
  onelogs.msg('info', 'imagemin / buffer / S3');

  const bufferArray = await s3GW.getObject('notre-dame-reims-base.png');
  if (bufferArray !== null) {
    const buffer = Buffer.concat(bufferArray);

    const data = await imagemin.buffer(buffer, {
      plugins: [
        imageminPngquant({
          quality: [0.6, 0.8],
        }),
      ],
    });

    onelogs.msg('info', util.inspect(data));
  }
}

{
  onelogs.msg('info', 'imagemin / buffer / S3 / Jimp');

  const bufferArray = await s3GW.getObject('notre-dame-reims-base.png');
  if (bufferArray !== null) {
    const buffer = Buffer.concat(bufferArray);
    const image = await Jimp.read(buffer);
    const bufferFromJimp = await image.getBufferAsync(Jimp.MIME_PNG);
    const data = await imagemin.buffer(bufferFromJimp, {
      plugins: [
        imageminPngquant({
          quality: [0.6, 0.8],
        }),
      ],
    });

    onelogs.msg('info', util.inspect(data));
  }
}

{
  onelogs.msg('info', 'S3 -> Buffer -> Sharp -> Buffer');

  const bufferArray = await s3GW.getObject('notre-dame-reims-base.png');
  if (bufferArray !== null) {
    const buffer = Buffer.concat(bufferArray);
    const image = await sharp(buffer);
    const data = await image.png({ palette: true }).toBuffer();
    onelogs.msg('info', util.inspect(data));
  }
}
