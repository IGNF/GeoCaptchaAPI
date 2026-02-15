import onelogs from '../utils/onelogs.js';
import oneglobals from '../utils/oneglobals.js';
import mdb from '../backend/mdb-gw.js';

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
    isRFC3339: true,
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
    default: 10000,
    escape: true,
    isInt: {
      options: {
        min: 1,
        max: 10000,
      },
      errorMessage: 'parameter nbObjects not in 1..10000',
    },
  },
};

const cuserPagingSchema = {
  ...pagingSchema,
  fields: {
    in: ['query'],
    optional: true,
    escape: true,
    isArray: { min: 1 },
    isIn: { options: [['appId', 'email', 'referer', 'role', 'createdAt', 'updatedAt']] },
    errorMessage: 'parameter fields error',
  },
};

const sessionPagingSchema = {
  ...pagingSchema,
  fields: {
    in: ['query'],
    optional: true,
    escape: true,
    isIn: { options: [['appId', 'email', 'referer', 'role', 'createdAt', 'updatedAt']] },
    isArray: { min: 1 },
  },
};

const kingpinPagingSchema = {
  ...pagingSchema,
  fields: {
    in: ['query'],
    optional: true,
    escape: true,
    isIn: { options: [['appId', 'email', 'referer', 'role', 'createdAt', 'updatedAt']] },
    isArray: { min: 1 },
  },
};

// capture d'une demande de pagination
// après le middleware auth
// pour les pages cuser, session et kingpin
async function findPage(collection, paginated, cursor, order, fields, nbObjects) {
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
      const now = new Date(Date.now());
      cursor = now.toISOString();
    }
    else {
      const epoch = new Date(null);
      cursor = epoch.toISOString();
    }
    onelogs.msg('debug', `cursor undefined forcing to ${cursor}`);
  }

  if (nbObjects === undefined || nbObjects === null || nbObjects < 1 || nbObjects > 10000) {
    nbObjects = 10000;
  }

  onelogs.msg('debug', {
    msg: `requesting ${collection} paginated: ${paginated}, cursor: ${cursor}, order: ${order}, fields: ${fields}, nbObjects: ${nbObjects}`,
  });

  try {
    result[collection] = await mdb.findPage(collection, cursor, order, fields, nbObjects);
    result.nbObjects = result[collection].length;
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
        const d = new Date(lastElement.updatedAt);
        if (order === 'newerFirst') {
          d.setMilliseconds(d.getMilliseconds() - 1);
        }
        else {
          d.setMilliseconds(d.getMilliseconds() + 1);
        }
        const newCursor = d.toISOString();
        onelogs.msg('debug', { order, cursor, updatedAt: lastElement.updatedAt, newCursor });

        let nextRequestString = `${oneglobals.get('API_ENDPOINT')}admin/${collection}?paginated=true&`;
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

export { findPage, cuserPagingSchema, sessionPagingSchema, kingpinPagingSchema };
