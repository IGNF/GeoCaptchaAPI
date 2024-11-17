import onelogs from '../utils/onelogs.js';
import mdb from '../backend/mdb-gw.js';
import s3Gw from '../backend/s3-gw.js';

// reseting tiles (if not linked to one kingpin)
async function reset_tiles() {
  onelogs.msg('verbose', 'Jobs / Kingpins / Reset');
  const result = {
    linkedTiles: 0,
    deletedTiles: 0,
    ok: false,
  };

  const index = 1;
  const slice = 100;
  let notEmpty = true;
  while (notEmpty) {
    try {
      onelogs.msg('debug', `searching Tiles from ${index} of length ${slice}`);

      const elems = await s3Gw.findAll(index, slice);
      if (elems === null || elems.length === 0) {
        onelogs.msg('debug', 'no objects retrieved');
        notEmpty = false;
      }
      else {
        onelogs.msg('debug', `${elems.length} objects retrieved`);

        for (const elem of elems) {
          // search for tiles
          const { name } = elem;
          onelogs.msg('debug', `reseting: ${elem}`);
          // searching referenced kingpin
          const kps = await mdb.tileLinkedToKingpin(name);
          if (kps === null) {
            onelogs.msg('error', 'error accessing MongoDB');
            return result;
          }
          else if (kps.length > 0) {
            result.linkedTiles += 1;
          }
          else {
            // delete tiles
            if (await s3Gw.deleteObject(name)) {
              result.deletedTiles += 1;
            }
          }
        }

        if (elems.length < 100) {
          // empty stack
          notEmpty = false;
        }
      }
    }
    catch (err) {
      onelogs.msg('error', err);
      return null;
    }
  }

  result.ok = true;
  return result;
}

export default { reset_tiles };
