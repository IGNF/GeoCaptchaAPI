import validator from 'validator';
import onelogs from '../utils/onelogs.js';
import mdb from '../backend/mdb-gw.js';
import s3Gw from '../backend/s3-gw.js';
import oneglobals from '../utils/oneglobals.js';

// reseting kingpins (and tiles linked)
// arguments :
// full == true => all kingpins are reseted
// full == false => kingpins between [begin, end] date-times are reseted
async function reset_kingpins(full, begin, end) {
  onelogs.msg('verbose', 'Jobs / Kingpins / Reset');

  let deletedKingpins = 0;
  let deletedTiles = 0;
  let date1 = null;
  let date2 = null;

  if (
    !full &&
    (!validator.isISO8601(begin, { strict: true, strictSeparator: true }) ||
      !validator.isISO8601(end, { strict: true, strictSeparator: true }))
  ) {
    onelogs.msg('error', `time arguments error : [${begin}, ${end}]`);
    return null;
  }
  else {
    date1 = new Date(begin).getTime();
    date2 = new Date(end).getTime();
    if (date1 >= date2) {
      onelogs.msg(
        'error',
        `arguments [begin,end], timestamps error : [${begin}, ${end}]`,
      );
      return null;
    }
  }

  // reseting kingpins...
  const index = 1;
  const slice = 100;
  let notEmpty = true;
  while (notEmpty) {
    try {
      onelogs.msg(
        'debug',
        `searching Kingpins from ${index} of length ${slice}`,
      );
      const elems = await mdb.findAll(
        oneglobals('COLLECTION_KINGPINS'),
        index,
        slice,
      );
      if (elems === null || elems.length === 0) {
        onelogs.msg('debug', 'no documents retrieved');
        notEmpty = false;
      }
      else {
        onelogs.msg('debug', `${elems.length} documents retrieved`);

        for (const elem of elems) {
          if (
            full ||
            (elem.updatedAt.getTime() >= date1 &&
              elem.updatedAt.getTime() <= date2)
          ) {
            // search for tiles
            const { _id, frontendId, backendId } = elem;
            onelogs.msg('debug', `reseting: ${elem}`);
            // delete kingpin
            if (
              await mdb.deleteObjectById(oneglobals('COLLECTION_KINGPINS'), _id)
            ) {
              deletedKingpins += 1;
            }
            // delete tiles
            if (await s3Gw.deleteObject(frontendId)) {
              deletedTiles += 1;
            }
            if (await s3Gw.deleteObject(backendId)) {
              deletedTiles += 1;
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

  return { deletedKingpins, deletedTiles };
}

export default { reset_kingpins };
