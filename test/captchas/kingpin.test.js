/**
  jeu test :
  https://wmts.geopf.fr/wmts?layer=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&style=normal&tilematrixset=PM&Service=WMTS&Request=GetTile&Version=1.0.0&Format=image/png&TileMatrix=17&TileCol=66879&TileRow=47960

  BACKEND = 'GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2';
  FRONTEND = 'ORTHOIMAGERY.ORTHOPHOTOS';

  id == SETE,
  zipcode == 34200,
  x == 66877,
  y == 47961,
  z == 17,
  mode == ortho,
  ok == true
**/

import sinon from 'sinon';

import wmts from '../../src/geopf/wmts.js';
import s3gw from '../../src/backend/s3-gw.js';

import sharp from 'sharp';
import fs from 'node:fs';
import util from 'util';

import dst from '../utils/colorimetry_mse.js';
import oneglobals from '../../src/utils/oneglobals.js';
import onelogs from '../../src/utils/onelogs.js';

import kingpin from '../../src/captchas/kingpin.js';

const nmae_treshold = 0.02;

const location = {
  coord: [66877, 47961],
  tileMatrix: 17,
  mode: 'ortho',
};

const challenge = {
  frontendId: 'sete-frontend',
  backendId: 'sete-backend',
  angle: 75,
};

describe('CAPTCHAS / KINGPIN / IMAGES', function () {
  context('Kingpin / RGB Tiles', function () {
    let sandbox = null;
    before('stubbing', function () {
      sandbox = sinon.createSandbox();

      const stubWMTSGet = sandbox.stub(wmts, 'tile');
      stubWMTSGet
        .withArgs(
          oneglobals.get('LAYER_PLAN'),
          location.tileMatrix,
          location.coord[0] - 1,
          location.coord[1],
        )
        .callsFake(async () => {
          onelogs.msg(
            'debug',
            `RED : ${location.tileMatrix}, [${location.coord[0] - 1},${location.coord[1]}]`,
          );
          return fs.readFileSync('./test/fixtures/tiles/tile_red.png');
        });

      stubWMTSGet
        .withArgs(
          oneglobals.get('LAYER_PLAN'),
          location.tileMatrix,
          location.coord[0],
          location.coord[1],
        )
        .callsFake(async () => {
          onelogs.msg(
            'debug',
            `GREEN : ${location.tileMatrix}, [${location.coord[0]},${location.coord[1]}]`,
          );
          return fs.readFileSync('./test/fixtures/tiles/tile_green.png');
        });

      stubWMTSGet
        .withArgs(
          oneglobals.get('LAYER_PLAN'),
          location.tileMatrix,
          location.coord[0] + 1,
          location.coord[1],
        )
        .callsFake(async () => {
          onelogs.msg(
            'debug',
            `BLUE : ${location.tileMatrix}, [${location.coord[0] + 1},${location.coord[1]}]`,
          );

          return fs.readFileSync('./test/fixtures/tiles/tile_blue.png');
        });

      stubWMTSGet
        .withArgs(
          oneglobals.get('LAYER_ORTHO'),
          location.tileMatrix,
          location.coord[0],
          location.coord[1],
        )
        .callsFake(async () => {
          onelogs.msg(
            'debug',
            `PINK : ${location.tileMatrix}, [${location.coord[0]},${location.coord[1]}]`,
          );

          return fs.readFileSync('./test/fixtures/tiles/tile_pink.jpg');
        });

      const s3GetObject = sandbox.stub(s3gw, 'getObject');

      s3GetObject.withArgs('sete-frontend').callsFake(async () => {
        return fs.readFileSync('./test/fixtures/tiles/frontend.png');
      });

      s3GetObject.withArgs('sete-backend').callsFake(async () => {
        return fs.readFileSync('./test/fixtures/tiles/composition.png');
      });
    });

    it('mkBaseImage reads RGB Tiles, makes compositions, renders buffers', async function () {
      const refBackendBuffer = await sharp(
        './test/fixtures/tiles/composition.png',
      )
        .removeAlpha() // png geopf ne comportent pas de canal alpha (transparence)
        .raw()
        .toBuffer({ resolveWithObject: true });

      const refFrontendBuffer = await sharp(
        './test/fixtures/tiles/frontend.png',
      )
        .removeAlpha() // png geopf ne comportent pas de canal alpha (transparence)
        .raw()
        .toBuffer({ resolveWithObject: true });

      const [backendBuffer, frontendBuffer] = await kingpin.mkBaseImage(
        location.coord,
        location.tileMatrix,
        location.mode,
      );

      const folderName = '.temp';
      if (!fs.existsSync(folderName)) {
        fs.mkdirSync(folderName);
      }

      await sharp(backendBuffer)
        .png({ palette: true })
        .toFile(`${folderName}/backend.png`);

      await sharp(frontendBuffer)
        .png({ palette: true })
        .toFile(`${folderName}/frontend.png`);

      const backend = await sharp(backendBuffer)
        .raw()
        .toBuffer({ resolveWithObject: true });

      const frontend = await sharp(frontendBuffer)
        .raw()
        .toBuffer({ resolveWithObject: true });

      {
        let mae = dst.mae_pixel_to_pixel(refBackendBuffer, backend);
        onelogs.msg('debug', `backend : ${util.inspect(mae)}`);
        if (mae.nmae >= nmae_treshold) {
          throw new Error('Above normalized mean squared error treshold');
        }
      }

      {
        let mae = dst.mae_pixel_to_pixel(refFrontendBuffer, frontend);
        onelogs.msg('debug', `frontend : ${util.inspect(mae)}`);
        if (mae.nmae >= nmae_treshold) {
          throw new Error('Above normalized mean squared error treshold');
        }
      }
    });

    it('getResource : reads RGB Tiles, makes compositions, rotates and renders buffers', async function () {
      const refBuffer = await sharp(
        './test/fixtures/tiles/challenge-ref-rgb.png',
      )
        .removeAlpha() // png geopf ne comportent pas de canal alpha (transparence)
        .raw()
        .toBuffer({ resolveWithObject: true });

      const challengeBuffer = await kingpin.getResource(challenge);

      const folderName = '.temp';
      if (!fs.existsSync(folderName)) {
        fs.mkdirSync(folderName);
      }

      await sharp(challengeBuffer)
        .png({ palette: true })
        .toFile(`${folderName}/challenge-rgb.png`);

      const rawBuffer = await sharp(challengeBuffer)
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });

      {
        let mae = dst.mae_pixel_to_pixel(refBuffer, rawBuffer);
        onelogs.msg('debug', `challenge buffer : ${util.inspect(mae)}`);
        if (mae.nmae >= nmae_treshold) {
          throw new Error('Above normalized mean squared error treshold');
        }
      }
    });

    after('restore stubbed', function () {
      sandbox.restore();
    });
  });

  context('Kingpin / WMTS Tiles', function () {
    let sandbox = null;
    before('stubbing', function () {
      sandbox = sinon.createSandbox();

      const stubWMTSGet = sandbox.stub(wmts, 'tile');
      stubWMTSGet
        .withArgs(
          oneglobals.get('LAYER_PLAN'),
          location.tileMatrix,
          location.coord[0] - 1,
          location.coord[1],
        )
        .callsFake(async () => {
          onelogs.msg(
            'debug',
            `LEFT : ${location.tileMatrix}, [${location.coord[0] - 1},${location.coord[1]}]`,
          );
          return fs.readFileSync(
            './test/fixtures/tiles/GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2-66876-47961.png',
          );
        });

      stubWMTSGet
        .withArgs(
          oneglobals.get('LAYER_PLAN'),
          location.tileMatrix,
          location.coord[0],
          location.coord[1],
        )
        .callsFake(async () => {
          onelogs.msg(
            'debug',
            `GREEN : ${location.tileMatrix}, [${location.coord[0]},${location.coord[1]}]`,
          );
          return fs.readFileSync(
            './test/fixtures/tiles/GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2-66877-47961.png',
          );
        });

      stubWMTSGet
        .withArgs(
          oneglobals.get('LAYER_PLAN'),
          location.tileMatrix,
          location.coord[0] + 1,
          location.coord[1],
        )
        .callsFake(async () => {
          onelogs.msg(
            'debug',
            `BLUE : ${location.tileMatrix}, [${location.coord[0] + 1},${location.coord[1]}]`,
          );

          return fs.readFileSync(
            './test/fixtures/tiles/GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2-66878-47961.png',
          );
        });

      stubWMTSGet
        .withArgs(
          oneglobals.get('LAYER_ORTHO'),
          location.tileMatrix,
          location.coord[0],
          location.coord[1],
        )
        .callsFake(async () => {
          onelogs.msg(
            'debug',
            `PINK : ${location.tileMatrix}, [${location.coord[0]},${location.coord[1]}]`,
          );

          return fs.readFileSync(
            './test/fixtures/tiles/ORTHOIMAGERY.ORTHOPHOTOS-66877-47961.png',
          );
        });

      const s3GetObject = sandbox.stub(s3gw, 'getObject');

      s3GetObject.withArgs('sete-frontend').callsFake(async () => {
        return fs.readFileSync(
          './test/fixtures/tiles/ORTHO-TEST-SETE--bandenoire.png',
        );
      });

      s3GetObject.withArgs('sete-backend').callsFake(async () => {
        return fs.readFileSync(
          './test/fixtures/tiles/PLAN-TEST-SETE--bandenoire.png',
        );
      });
    });

    it('mkBaseImage reads WMTS Tiles, makes compositions, renders buffers', async function () {
      const refBackendBuffer = await sharp(
        './test/fixtures/tiles/PLAN-TEST-SETE--bandenoire.png',
      )
        .removeAlpha() // png geopf ne comportent pas de canal alpha (transparence)
        .raw()
        .toBuffer({ resolveWithObject: true });

      const refFrontendBuffer = await sharp(
        './test/fixtures/tiles/ORTHO-TEST-SETE--bandenoire.png',
      )
        .removeAlpha() // png geopf ne comportent pas de canal alpha (transparence)
        .raw()
        .toBuffer({ resolveWithObject: true });

      const [backendBuffer, frontendBuffer] = await kingpin.mkBaseImage(
        location.coord,
        location.tileMatrix,
        location.mode,
      );

      const folderName = '.temp';
      if (!fs.existsSync(folderName)) {
        fs.mkdirSync(folderName);
      }

      await sharp(backendBuffer)
        .png({ palette: true })
        .toFile(`${folderName}/backend-plan.png`);

      await sharp(frontendBuffer)
        .png({ palette: true })
        .toFile(`${folderName}/frontend-ortho.png`);

      const backend = await sharp(backendBuffer)
        .raw()
        .toBuffer({ resolveWithObject: true });

      const frontend = await sharp(frontendBuffer)
        .raw()
        .toBuffer({ resolveWithObject: true });

      {
        let mae = dst.mae_pixel_to_pixel(refBackendBuffer, backend);
        onelogs.msg('debug', `backend : ${util.inspect(mae)}`);
        if (mae.nmae >= nmae_treshold) {
          throw new Error('Above normalized mean squared error treshold');
        }
      }

      {
        let mae = dst.mae_pixel_to_pixel(refFrontendBuffer, frontend);
        onelogs.msg('debug', `frontend : ${util.inspect(mae)}`);
        if (mae.nmae >= 0.01) {
          throw new Error('Above normalized mean squared error treshold');
        }
      }
    });

    it('getResource : reads WMTS Tiles, makes compositions, rotates and renders buffers', async function () {
      const refBuffer = await sharp(
        './test/fixtures/tiles/challenge-ref-wmts.png',
      )
        .removeAlpha() // png geopf ne comportent pas de canal alpha (transparence)
        .raw()
        .toBuffer({ resolveWithObject: true });

      const challengeBuffer = await kingpin.getResource(challenge);

      const folderName = '.temp';
      if (!fs.existsSync(folderName)) {
        fs.mkdirSync(folderName);
      }

      await sharp(challengeBuffer)
        .png({ palette: true })
        .toFile(`${folderName}/challenge-wmts.png`);

      const rawBuffer = await sharp(challengeBuffer)
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });

      {
        let mae = dst.mae_pixel_to_pixel(refBuffer, rawBuffer);
        onelogs.msg('debug', `challenge buffer : ${util.inspect(mae)}`);
        if (mae.nmae >= nmae_treshold) {
          throw new Error('Above normalized mean squared error treshold');
        }
      }
    });

    after('restore stubbed', function () {
      sandbox.restore();
    });
  });

  context('Kingpin / bad images', function () {
    it('nmae treshold detects too different images', async function () {
      const buffer1 = await sharp(
        './test/fixtures/tiles/PLAN-TEST-SETE-361.png',
      )
        .removeAlpha() // png geopf ne comportent pas de canal alpha (transparence)
        .raw()
        .toBuffer({ resolveWithObject: true });

      const buffer2 = await sharp(
        './test/fixtures/tiles/PLAN-TEST-SETE--bandenoire.png',
      )
        .removeAlpha() // png geopf ne comportent pas de canal alpha (transparence)
        .raw()
        .toBuffer({ resolveWithObject: true });

      {
        let mae = dst.mae_pixel_to_pixel(buffer1, buffer2);
        onelogs.msg('debug', `infos : ${util.inspect(mae)}`);
        if (mae.nmae <= nmae_treshold) {
          throw new Error(
            'normalized mean squared error treshold does not detect different images',
          );
        }
      }
    });
    it('nmae treshold detects images with 1 pixel translation', async function () {
      const buffer1 = await sharp(
        './test/fixtures/tiles/PLAN-TEST-SETE-361.png',
      )
        .removeAlpha() // png geopf ne comportent pas de canal alpha (transparence)
        .raw()
        .toBuffer({ resolveWithObject: true });

      const buffer2 = await sharp(
        './test/fixtures/tiles/PLAN-TEST-SETE-361-decalage-1-pixel.png',
      )
        .removeAlpha() // png geopf ne comportent pas de canal alpha (transparence)
        .raw()
        .toBuffer({ resolveWithObject: true });

      {
        let mae = dst.mae_pixel_to_pixel(buffer1, buffer2);
        onelogs.msg('debug', `infos : ${util.inspect(mae)}`);
        if (mae.nmae <= nmae_treshold) {
          throw new Error(
            'normalized mean squared error treshold does not detect different images',
          );
        }
      }
    });
  });
  context('Kingpin / rebuild RGB image from getResource', function () {
    let sandbox = null;
    before('stubbing', function () {
      sandbox = sinon.createSandbox();

      const s3GetObject = sandbox.stub(s3gw, 'getObject');

      s3GetObject.withArgs('sete-frontend').callsFake(async () => {
        return fs.readFileSync('./test/fixtures/tiles/composition.png');
      });

      s3GetObject.withArgs('sete-backend').callsFake(async () => {
        return fs.readFileSync('./test/fixtures/tiles/composition.png');
      });
    });

    it('getResource : reads tiles, makes compositions, rotates and renders buffers', async function () {
      const refBuffer = await sharp(
        './test/fixtures/tiles/composition-300x200.png',
      )
        .removeAlpha() // png geopf ne comportent pas de canal alpha (transparence)
        .raw()
        .toBuffer({ resolveWithObject: true });

      const challengeBuffer = await kingpin.getResource(challenge);

      const folderName = '.temp';
      if (!fs.existsSync(folderName)) {
        fs.mkdirSync(folderName);
      }

      await sharp(challengeBuffer)
        .png({ palette: true })
        .toFile(`${folderName}/challenge-no-rotation.png`);

      const rawBuffer = await sharp(challengeBuffer)
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });

      {
        let mae = dst.mae_pixel_to_pixel(refBuffer, rawBuffer);
        onelogs.msg('debug', `challenge buffer : ${util.inspect(mae)}`);
        if (mae.nmae >= nmae_treshold) {
          throw new Error('Above normalized mean squared error treshold');
        }
      }
    });

    after('restore stubbed', function () {
      sandbox.restore();
    });
  });
  context('Kingpin / rebuild Ortho image from getResource', function () {
    let sandbox = null;
    before('stubbing', function () {
      sandbox = sinon.createSandbox();

      const s3GetObject = sandbox.stub(s3gw, 'getObject');

      s3GetObject.withArgs('sete-frontend').callsFake(async () => {
        return fs.readFileSync('./test/fixtures/tiles/ORTHO-TEST-SETE-361.png');
      });

      s3GetObject.withArgs('sete-backend').callsFake(async () => {
        return fs.readFileSync('./test/fixtures/tiles/ORTHO-TEST-SETE-361.png');
      });
    });

    it('getResource : reads tiles, makes compositions, rotates and renders buffers', async function () {
      const refBuffer = await sharp(
        './test/fixtures/tiles/ORTHO-TEST-SETE-300x200.png',
      )
        .removeAlpha() // png geopf ne comportent pas de canal alpha (transparence)
        .raw()
        .toBuffer({ resolveWithObject: true });

      const challengeT = {
        frontendId: 'sete-frontend',
        backendId: 'sete-backend',
        angle: 0,
      };
      const challengeBuffer = await kingpin.getResource(challengeT);

      const folderName = '.temp';
      if (!fs.existsSync(folderName)) {
        fs.mkdirSync(folderName);
      }

      await sharp(challengeBuffer)
        .png({ palette: true })
        .toFile(`${folderName}/challenge-ortho-no-rotation.png`);

      const rawBuffer = await sharp(challengeBuffer)
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });

      {
        let mae = dst.mae_pixel_to_pixel(refBuffer, rawBuffer);
        onelogs.msg('debug', `challenge buffer : ${util.inspect(mae)}`);
        if (mae.nmae >= nmae_treshold) {
          throw new Error('Above normalized mean squared error treshold');
        }
      }
    });

    after('restore stubbed', function () {
      sandbox.restore();
    });
  });
});
