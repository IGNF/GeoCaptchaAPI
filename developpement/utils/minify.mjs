import imagemin from 'imagemin';
import imageminPngquant from 'imagemin-pngquant';
import util from 'util';
import sharp from 'sharp';

import onelogs from '../../src/utils/onelogs.js';

const filename = '.temp/fic2.png';

{
  onelogs.msg('info', 'imagemin / files');

  const files = await imagemin([filename], {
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
  onelogs.msg('info', 'Sharp / sharp-png.png / png({ palette: true })');

  const filenameOut = '.temp/sharp-png.png';
  await sharp(filename).png({ palette: true }).toFile(filenameOut);
}

{
  onelogs.msg(
    'info',
    'Sharp / sharp-quality.png / png({ palette: true, quality: 50 })',
  );

  const qlties = [10, 20, 30, 40, 50, 60, 70, 80, 90];
  for (let qlty in qlties) {
    const filenameOut = `.temp/sharp-quality-${qlties[qlty]}.png`;
    await sharp(filename)
      .png({ palette: true, quality: qlties[qlty] })
      .toFile(filenameOut);
  }
}

{
  onelogs.msg(
    'info',
    'Sharp / sharp-compressionlevel.png / png({ palette: true, compressionLevel: 9 })',
  );

  const filenameOut = '.temp/sharp-compressionlevel.png';
  await sharp(filename)
    .png({ palette: true, compressionLevel: 9 })
    .toFile(filenameOut);
}
