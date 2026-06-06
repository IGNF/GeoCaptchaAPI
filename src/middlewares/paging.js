import onelogs from '../utils/onelogs.js';
import oneglobals from '../utils/oneglobals.js';
import mdb from '../backend/mdb-gw.js';

const MAX_OBJECT_PER_PAGE = 10000;
const TIMESTAMP_MS_MIN = 915145200000;
const TIMESTAMP_MS_MAX = 7258114800000;

const pagingSchema = {
  paginated: {
    in: ['query'],
    optional: true,
    isBoolean: true,
    errorMessage: 'parameter paginated error',
    escape: true,
  },
  cursor: {
    in: ['query'],
    optional: true,
    escape: true,
    isInt: {
      options: {
        min: TIMESTAMP_MS_MIN,
        max: TIMESTAMP_MS_MAX,
      },
      errorMessage: 'parameter cursor not in TIMESTAMP_MS range',
    },
    errorMessage: 'parameter cursor error',
  },
  order: {
    in: ['query'],
    optional: true,
    escape: true,
    isIn: { options: [['olderFirst', 'newerFirst']] },
    errorMessage: 'parameter order error',
  },
  nbObjects: {
    in: ['query'],
    optional: true,
    default: 100,
    escape: true,
    isInt: {
      options: {
        min: 1,
        max: MAX_OBJECT_PER_PAGE,
      },
      errorMessage: `parameter nbObjects not in 1..${MAX_OBJECT_PER_PAGE}`,
    },
  },
};

// capture d'une demande de pagination
// après le middleware auth
async function findPage(route, collection, paginated, cursor, order, fields, nbObjects) {
  onelogs.msg('info', { function: 'Paging collection' });
  let result = {};

  if (paginated === 'true') {
    paginated = true;
  }
  else {
    paginated = false;
  }

  if (paginated) {
    if (!fields.includes('updatedAt')) {
      fields.push('updatedAt');
    }
  }

  if (order === undefined) {
    order = 'olderFirst';
    onelogs.msg('debug', `order undefined forcing to ${order}`);
  }

  if (cursor === undefined) {
    if (order === 'newerFirst') {
      cursor = Date.now();
    }
    else {
      cursor = Date.parse('2025-01-01T00:00:00.000Z');
    }
    onelogs.msg('debug', `cursor undefined forcing to ${cursor}`);
  }

  if (nbObjects === undefined || nbObjects === null || nbObjects < 1) {
    nbObjects = pagingSchema.nbObjects.default;
  }
  else if (nbObjects > MAX_OBJECT_PER_PAGE) {
    nbObjects = MAX_OBJECT_PER_PAGE;
  }

  onelogs.msg('debug', {
    msg: `requesting ${route} paginated: ${paginated}, cursor: ${cursor}, order: ${order}, fields: ${fields}, nbObjects: ${nbObjects}`,
  });

  try {
    result[collection] = await mdb.findPage(collection, cursor, order, fields, nbObjects);
    if (!Array.isArray(result[collection])) {
      onelogs.msg('error', { msg: 'mdb.findPage result is not an array' });
      return null;
    }
    result.nbObjects = result[collection].length;

    result.nbTotalObjects = await mdb.count(collection);
  }
  catch (err) {
    onelogs.msg('info', err);
    result.msg = 'internal server error';
    return null;
  }

  if (paginated) {
    if (result[collection].length === 0) {
      result.next = null;
    }
    else {
      const lastElement = result[collection][result[collection].length - 1];
      if ((!'updatedAt') in lastElement) {
        onelogs.msg('error', { msg: 'no updatedAt in lastElement', lastElement });
        result.next = null;
      }
      else {
        let t = lastElement.updatedAt;
        if (t instanceof Date) {
          t = t.toISOString();
        }
        else {
          onelogs.msg('error', { msg: 'mongo field updatedAt is not a Date object', lastElement });
          return null;
        }
        let newCursor = Date.parse(t);

        if (order === 'newerFirst') {
          newCursor -= 1;
        }
        else {
          newCursor += 1;
        }
        onelogs.msg('debug', { order, cursor, updatedAt: lastElement.updatedAt, newCursor });

        let nextRequestString = `${oneglobals.get('API_ENDPOINT')}/admin/${route}?paginated=true&`;
        nextRequestString += `cursor=${encodeURIComponent(newCursor)}&`;
        nextRequestString += `order=${encodeURIComponent(order)}&`;
        nextRequestString += `nbObjects=${encodeURIComponent(nbObjects)}`;
        for (const field of fields) {
          nextRequestString += `&fields=${encodeURIComponent(field)}`;
        }

        result.next = nextRequestString;
      }
    }
  }

  return result;
}

export { findPage, pagingSchema };
