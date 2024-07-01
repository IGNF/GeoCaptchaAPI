import { Buffer } from 'buffer';

import onelogs from './onelogs.js';

/**
 * Rotates an image counter-clockwise by an arbitrary number of degrees. NB: 'jimpImage' must be a Jimp object.
 * @param {number} deg the number of degrees to rotate the image by
 * @param {string|boolean} mode (optional) resize mode or a boolean, if false then the width and height of the image will not be changed
 ******************************
 * PATCH Plugin Jimp / Rotate
 ******************************
 */
function advancedRotate(jimpImage, deg, mode) {
  onelogs.msg('debug', 'onerotate / AdvancedRotate');

  deg %= 360;
  const rad = (deg * Math.PI) / 180;
  const cosine = Math.cos(rad);
  const sine = Math.sin(rad);

  // the final width and height will change if resize == true
  let w = jimpImage.bitmap.width;
  let h = jimpImage.bitmap.height;

  if (mode === true || typeof mode === 'string') {
    // resize the image to it maximum dimension and blit the existing image
    // onto the center so that when it is rotated the image is kept in bounds

    // http://stackoverflow.com/questions/3231176/how-to-get-size-of-a-rotated-rectangle
    // Plus 1 border pixel to ensure to show all rotated result for some cases.
    w =
      Math.ceil(
        Math.abs(jimpImage.bitmap.width * cosine) +
          Math.abs(jimpImage.bitmap.height * sine),
      ) + 1;
    h =
      Math.ceil(
        Math.abs(jimpImage.bitmap.width * sine) +
          Math.abs(jimpImage.bitmap.height * cosine),
      ) + 1;
    // Ensure destination to have even size to a better result.
    if (w % 2 !== 0) {
      w++;
    }

    if (h % 2 !== 0) {
      h++;
    }

    const c = jimpImage.cloneQuiet();
    onelogs.msg('debug', 'instance cloned');
    jimpImage.scanQuiet(
      0,
      0,
      jimpImage.bitmap.width,
      jimpImage.bitmap.height,
      function (x, y, idx) {
        jimpImage.bitmap.data.writeUInt32BE(jimpImage._background, idx);
      },
    );
    onelogs.msg('debug', 'background colored');

    const max = Math.max(w, h, jimpImage.bitmap.width, jimpImage.bitmap.height);
    jimpImage.resize(max, max, mode);
    onelogs.msg('debug', `image resized: ${max}`);

    jimpImage.blit(
      c,
      jimpImage.bitmap.width / 2 - c.bitmap.width / 2,
      jimpImage.bitmap.height / 2 - c.bitmap.height / 2,
    );
    onelogs.msg('debug', 'image blitted');
  }

  const bW = jimpImage.bitmap.width;
  const bH = jimpImage.bitmap.height;
  const dstBuffer = Buffer.alloc(jimpImage.bitmap.data.length);
  onelogs.msg('debug', 'destination buffer allocated');

  function createTranslationFunction(deltaX, deltaY) {
    return function (x, y) {
      return {
        x: x + deltaX,
        y: y + deltaY,
      };
    };
  }

  const translate2Cartesian = createTranslationFunction(-(bW / 2), -(bH / 2));
  const translate2Screen = createTranslationFunction(
    bW / 2 + 0.5,
    bH / 2 + 0.5,
  );

  for (let y = 1; y <= bH; y++) {
    for (let x = 1; x <= bW; x++) {
      const cartesian = translate2Cartesian(x, y);
      const source = translate2Screen(
        cosine * cartesian.x - sine * cartesian.y,
        cosine * cartesian.y + sine * cartesian.x,
      );
      const dstIdx = (bW * (y - 1) + x - 1) << 2;

      if (source.x >= 0 && source.x < bW && source.y >= 0 && source.y < bH) {
        const srcIdx = ((bW * (source.y | 0) + source.x) | 0) << 2;
        const pixelRGBA = jimpImage.bitmap.data.readUInt32BE(srcIdx);
        dstBuffer.writeUInt32BE(pixelRGBA, dstIdx);
      }
      else {
        // reset off-image pixels
        dstBuffer.writeUInt32BE(jimpImage._background, dstIdx);
      }
    }
  }

  jimpImage.bitmap.data = dstBuffer;
  onelogs.msg('debug', 'destination rotated');

  if (mode === true || typeof mode === 'string') {
    // now crop the image to the final size
    const x = bW / 2 - w / 2;
    const y = bH / 2 - h / 2;
    jimpImage.crop(x, y, w, h);
    onelogs.msg('debug', 'destination cropped');
  }
}

export default { advancedRotate };
