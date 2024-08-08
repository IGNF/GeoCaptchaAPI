import oneglobals from '../../src/utils/oneglobals.js';

async function isBucket_tiles_ok(bucketName) {
  if (bucketName === oneglobals('S3_TILES_BUCKET')) {
    return true;
  }
  else {
    throw new Error(
      `bucket ${bucketName} instead of ${oneglobals('S3_TILES_BUCKET')}`,
    );
  }
}

async function isBucket_tiles_ko() {
  return false;
}

export default { isBucket_tiles_ok, isBucket_tiles_ko };
