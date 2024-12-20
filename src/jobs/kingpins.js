import validator from 'validator';
import onelogs from '../utils/onelogs.js';
import mdb from '../backend/mdb-gw.js';
import s3Gw from '../backend/s3-gw.js';
import oneglobals from '../utils/oneglobals.js';

// reseting kingpins (and tiles linked)
// arguments :
// full == true => all kingpins are reseted
// full == false => kingpins between [begin, end] date-times are reseted
// inactive == true => only inactive kingpins are considered
async function reset_kingpins(full, begin, end, inactive) {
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
  try {
    const elems = await mdb.findAllNoRestriction(
      oneglobals('COLLECTION_KINGPINS'),
    );
    onelogs.msg('debug', `${elems.length} documents retrieved`);

    for (const elem of elems) {
      // inactive == true => non inactive elements are by-passed
      if (inactive && elem.inactive == false) {
        continue;
      }

      // full or timestamped elements are considered
      if (
        full ||
        (elem.updatedAt.getTime() >= date1 && elem.updatedAt.getTime() <= date2)
      ) {
        // search for tiles
        const { _id, frontendId, backendId } = elem;
        onelogs.msg('debug', `reseting: ${elem._id}`);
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
  }
  catch (err) {
    onelogs.msg('error', err);
    return null;
  }

  return { deletedKingpins, deletedTiles };
}

export default { reset_kingpins };
