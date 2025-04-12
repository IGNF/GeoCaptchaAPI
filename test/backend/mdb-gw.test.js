import sinon from 'sinon';
import { expect } from 'chai';
import mongoose from 'mongoose';

import mdb from '../../src/backend/mdb-gw.js';
import mdbFixtures from '../fixtures/mdb_fixtures.js';
import onelogs from '../../src/utils/onelogs.js';
import oneglobals from '../../src/utils/oneglobals.js';

describe('MDB-GW TEST SUITE', function () {
  context('testing find n objects...', function () {
    let sandbox = null;
    before('stubbing', async function () {
      sandbox = sinon.createSandbox();
      sandbox.stub(mongoose, 'connect').callsFake(async () => {
        onelogs.msg('debug', 'calls fake monggose / connect');
        return true;
      });
      const stubFind = sandbox.stub(mongoose.Model, 'find');
      stubFind
        .withArgs({}, null, {
          limit: 3,
          skip: 0,
        })
        .callsFake(async () => {
          onelogs.msg('debug', 'calls fake mongoose / find');
          return mdbFixtures.listOfDocuments.slice(2, 5);
        });
    });
    it('Fetch n docs...', async function () {
      const docs = await mdb.findAll(
        oneglobals.get('COLLECTION_KINGPINS'),
        1,
        3,
      );
      expect(docs).to.be.an.instanceof(Array).to.have.lengthOf(3);
      expect(docs[0])
        .to.have.keys(
          'tileCoord',
          'name',
          'tileMatrix',
          'backendId',
          'frontendId',
          'inactive',
          'createdAt',
          'updatedAt',
        )
        .to.eql(mdbFixtures.listOfDocuments[2]);
    });
    it('controls firstobject is not 0', async function () {
      const b = await mdb.findAll('kigpins', 0, 3);
      expect(b).to.be.null;
    });
    it('controls firstobject is not negative', async function () {
      const b = await mdb.findAll('kingpins', -10, 3);
      expect(b).to.be.null;
    });
    after('restore stubbed', function () {
      // completely restore all fakes created through the sandbox
      sandbox.restore();
    });
  });

  context('testing findAll...', function () {
    let sandbox = null;
    before('stubbing', async function () {
      sandbox = sinon.createSandbox();
      sandbox.stub(mongoose, 'connect').callsFake(async () => {
        onelogs.msg('debug', 'calls fake monggose / connect');
        return true;
      });
      const stubFindAll = sandbox.stub(mongoose.Model, 'find');
      stubFindAll.withArgs({}).callsFake(async () => {
        onelogs.msg('debug', 'calls fake mongoose / model');
        return mdbFixtures.listOfDocuments;
      });
    });
    it('Fetch alls docs in collection...', async function () {
      const docs = await mdb.findAllNoRestriction(
        oneglobals.get('COLLECTION_KINGPINS'),
      );
      expect(docs)
        .to.be.an.instanceof(Array)
        .to.have.lengthOf(mdbFixtures.listOfDocuments.length);
      expect(docs[1])
        .to.have.keys(
          'tileCoord',
          'name',
          'tileMatrix',
          'backendId',
          'frontendId',
          'inactive',
          'createdAt',
          'updatedAt',
        )
        .to.eql(mdbFixtures.listOfDocuments[1]);
    });
    after('restore stubbed', function () {
      // completely restore all fakes created through the sandbox
      sandbox.restore();
    });
  });

  context('testing getObject...', function () {
    let sandbox = null;
    before('stubbing', async function () {
      sandbox = sinon.createSandbox();
      sandbox.stub(mongoose, 'connect').callsFake(async () => {
        return true;
      });
      const stubFindById = sandbox.stub(mongoose.Model, 'findById');
      stubFindById.withArgs('5e1a0651741b255ddda996c4').callsFake(async () => {
        return { content: 'ObjectId consistant and found' };
      });
      stubFindById.withArgs('56cb91bdc3464f14678934ca').callsFake(async () => {
        return null;
      });
      stubFindById.withArgs('fakeid').callsFake(async () => {
        throw new Error('mongoose error on fakeid');
      });
    });
    it('Fetch doc...', async function () {
      const doc = await mdb.getObject('kingpins', '5e1a0651741b255ddda996c4');
      expect(doc)
        .to.be.an('object')
        .to.have.keys('content')
        .to.eql({ content: 'ObjectId consistant and found' });
    });
    it('Get null if no document', async function () {
      const doc = await mdb.getObject('kingpins', '56cb91bdc3464f14678934ca');
      expect(doc).to.be.null;
    });
    it('throws error with fake id', async function () {
      const doc = await mdb.getObject('kingpins', 'fakeid');
      expect(doc).to.be.null;
    });
    after('restore stubbed', function () {
      // completely restore all fakes created through the sandbox
      sandbox.restore();
    });
  });

  context('testing findObjectByName...', function () {
    let sandbox = null;
    before('stubbing', async function () {
      sandbox = sinon.createSandbox();
      sandbox.stub(mongoose, 'connect').callsFake(async () => {
        return true;
      });
      const stubFindOne = sandbox.stub(mongoose.Model, 'findOne');
      stubFindOne
        .withArgs({ name: '570-02000' }, '-_id')
        .callsFake(async () => {
          return mdbFixtures.listOfDocuments[0];
        });
      stubFindOne
        .withArgs({ name: '570-02000ddd' }, '-_id')
        .callsFake(async () => {
          return null;
        });
    });
    it('GET existing document...', async function () {
      const doc = await mdb.findObjectByName('kingpins', '570-02000');
      expect(doc).to.be.an('object').to.eql(mdbFixtures.listOfDocuments[0]);
    });
    it('Get null if no document', async function () {
      const doc = await mdb.findObjectByName('kingpins', '570-02000ddd');
      expect(doc).to.be.null;
    });
    after('restore stubbed', function () {
      // completely restore all fakes created through the sandbox
      sandbox.restore();
    });
  });

  context('testing createObject...', function () {
    let sandbox = null;
    before('stubbing', async function () {
      sandbox = sinon.createSandbox();
      sandbox.stub(mongoose, 'connect').callsFake(async () => {
        return true;
      });
      const stubSave = sandbox.stub(mongoose.Model.prototype, 'save');
      stubSave.callsFake(async () => {
        return mdbFixtures.listOfDocuments[0];
      });
    });
    it('SAVE new document...', async function () {
      const doc = await mdb.createObject(
        'kingpins',
        mdbFixtures.listOfDocuments[0],
      );
      expect(doc).to.be.an('object').to.eql(mdbFixtures.listOfDocuments[0]);
    });
    after('restore stubbed', function () {
      // completely restore all fakes created through the sandbox
      sandbox.restore();
    });
  });

  context('testing putObject...', function () {
    let sandbox = null;
    let updateDocument = null;
    before('stubbing', async function () {
      sandbox = sinon.createSandbox();
      sandbox.stub(mongoose, 'connect').callsFake(async () => {
        return true;
      });
      const stubGetOne = sandbox.stub(mongoose.Model, 'findById');
      stubGetOne
        .withArgs(mdbFixtures.docTestPutObject._id)
        .callsFake(async () => {
          const model = await mdb.getModel('kingpin');
          return new model(mdbFixtures.docTestPutObject);
        });
      stubGetOne.withArgs('5e1a0651741b255ddda996e7').callsFake(async () => {
        return null;
      });
      const stubSave = sandbox.stub(mongoose.Model.prototype, 'save');
      stubSave.callsFake(async () => {
        return mdbFixtures.docTestPutObject;
      });
      updateDocument = mdbFixtures.docTestPutObject;
      updateDocument.tileMatrix = 120;
    });
    it('PUT new document...', async function () {
      const doc = await mdb.putObject(
        'kingpins',
        mdbFixtures.newDocTestPutObject,
      );
      expect(doc).to.eql(mdbFixtures.docTestPutObject);
    });
    it('UPDATE document', async function () {
      const doc = await mdb.putObject('kingpins', mdbFixtures.docTestPutObject);
      expect(doc).to.eql(mdbFixtures.docTestPutObject);
    });
    after('restore stubbed', function () {
      // completely restore all fakes created through the sandbox
      sandbox.restore();
    });
  });

  context('testing deleteObject by name...', function () {
    let sandbox = null;
    before('stubbing', async function () {
      sandbox = sinon.createSandbox();
      sandbox.stub(mongoose, 'connect').callsFake(async () => {
        return true;
      });
      const stubFindOneAndDelete = sandbox.stub(
        mongoose.Model,
        'findOneAndDelete',
      );
      stubFindOneAndDelete
        .withArgs({ name: '570-02000' })
        .callsFake(async () => {
          return true;
        });
      stubFindOneAndDelete
        .withArgs({ name: '570-02000ddd' })
        .callsFake(async () => {
          return false;
        });
    });
    it('DEL existing document...', async function () {
      const doc = await mdb.deleteObjectByName('kingpins', '570-02000');
      expect(doc).to.be.true;
    });
    it('Get true with no existing document', async function () {
      const doc = await mdb.deleteObjectByName('kingpins', '570-02000ddd');
      expect(doc).to.be.true;
    });
    it('GET null if collection not existing', async function () {
      const doc = await mdb.deleteObjectByName(
        'kingpinsddd',
        '570-02000dddttt',
      );
      expect(doc).to.be.null;
    });
    after('restore stubbed', function () {
      // completely restore all fakes created through the sandbox
      sandbox.restore();
    });
  });

  context('testing deleteObject by Id...', function () {
    let sandbox = null;
    before('stubbing', async function () {
      sandbox = sinon.createSandbox();
      sandbox.stub(mongoose, 'connect').callsFake(async () => {
        return true;
      });
      const stubFindOneAndDelete = sandbox.stub(
        mongoose.Model,
        'findOneAndDelete',
      );
      stubFindOneAndDelete
        .withArgs({ _id: mdbFixtures.docTestPutObject._id })
        .callsFake(async () => {
          return true;
        });
    });
    it('DEL existing document...', async function () {
      const res = await mdb.deleteObjectById(
        'kingpins',
        mdbFixtures.docTestPutObject._id,
      );
      expect(res).to.be.true;
    });
    it('GET null if collection not existing', async function () {
      const doc = await mdb.deleteObjectById('kingpinsddd', '570-02000dddttt');
      expect(doc).to.be.null;
    });
    after('restore stubbed', function () {
      // completely restore all fakes created through the sandbox
      sandbox.restore();
    });
  });

  context('testing deleteAllObjects...', function () {
    let sandbox = null;
    before('stubbing', async function () {
      sandbox = sinon.createSandbox();
      sandbox.stub(mongoose, 'connect').callsFake(async () => {
        return true;
      });
      const stubDeleteAllObjects = sandbox.stub(mongoose.Model, 'deleteMany');
      stubDeleteAllObjects.withArgs({}).callsFake(async () => {
        return { ok: 1, deletedCount: 20, n: 20 };
      });
    });
    it('DEL all existing document...', async function () {
      const n = await mdb.deleteAllObjects('kingpins');
      expect(n).to.eql(20);
    });
    it('GET null if collection not existing', async function () {
      const doc = await mdb.deleteObjectByName(
        'kingpinsddd',
        '570-02000dddttt',
      );
      expect(doc).to.be.null;
    });
    after('restore stubbed', function () {
      // completely restore all fakes created through the sandbox
      sandbox.restore();
    });
  });

  context('testing delete Objects in intervall...', function () {
    let sandbox = null;
    let begin = '2024-11-22T22:42:10.528Z';
    let end = '2024-11-22T22:42:20.064Z';
    before('stubbing', async function () {
      sandbox = sinon.createSandbox();
      sandbox.stub(mongoose, 'connect').callsFake(async () => {
        return true;
      });
      const stubDeleteObjectsInInterval = sandbox.stub(
        mongoose.Model,
        'deleteMany',
      );

      stubDeleteObjectsInInterval
        .withArgs({
          updatedAt: { $gt: begin, $lt: end },
        })
        .callsFake(async () => {
          onelogs.msg(
            'debug',
            'Calls fake deleteMany with begin, end parameters',
          );
          return { deletedCount: 1 };
        });
    });
    it('DEL all existing document in intervall...', async function () {
      const n = await mdb.deleteObjectsInInterval('kingpins', begin, end);
      expect(n).to.eql(1);
    });
    it('GET null if collection not existing', async function () {
      const doc = await mdb.deleteObjectsInInterval('kingpinsddd', begin, end);
      expect(doc).to.be.null;
    });
    after('restore stubbed', function () {
      // completely restore all fakes created through the sandbox
      sandbox.restore();
    });
  });

  context('testing getRandomObjects...', function () {
    let sandbox = null;
    before('stubbing', async function () {
      sandbox = sinon.createSandbox();
      sandbox.stub(mongoose, 'connect').callsFake(async () => {
        onelogs.msg('debug', 'calls fake mongoose connect');
        return true;
      });
      const stubAggregate = sandbox.stub(mongoose.Model, 'aggregate');
      stubAggregate
        .withArgs([{ $match: { inactive: false } }, { $sample: { size: 5 } }])
        .callsFake(async () => {
          onelogs.msg(
            'debug',
            'calls fake model / agggregate with [{ $match: { inactive: false } }, { $sample: { size: 5 } }]',
          );
          return mdbFixtures.listOfDocuments.slice(4, 9);
        });
    });
    it('GET random documents...', async function () {
      const docs = await mdb.getRandomObjects(
        oneglobals.get('COLLECTION_KINGPINS'),
        5,
      );
      expect(docs).to.be.an.instanceof(Array).to.be.lengthOf(5);
      expect(docs[0]).to.eql(mdbFixtures.listOfDocuments[4]);
    });
    it('Get null if no collection', async function () {
      const docs = await mdb.getRandomObjects('kingpinsddd');
      expect(docs).to.be.null;
    });
    after('restore stubbed', function () {
      // completely restore all fakes created through the sandbox
      sandbox.restore();
    });
  });

  context('testing count...', function () {
    let sandbox = null;
    before('stubbing', async function () {
      sandbox = sinon.createSandbox();
      sandbox.stub(mongoose, 'connect').callsFake(async () => {
        return true;
      });
      const stubEstimatedDocumentCount = sandbox.stub(
        mongoose.Model,
        'estimatedDocumentCount',
      );
      stubEstimatedDocumentCount.callsFake(async () => {
        return 20;
      });
    });
    it('Counts documents ...', async function () {
      const nb = await mdb.count('kingpins');
      expect(nb).to.eql(20);
    });
    it('Get null if no colection', async function () {
      const nb = await mdb.count('kingpinsddd');
      expect(nb).to.be.null;
    });
    after('restore stubbed', function () {
      // completely restore all fakes created through the sandbox
      sandbox.restore();
    });
  });

  context('testing findUserCredentials...', function () {
    let sandbox = null;
    before('stubbing', async function () {
      sandbox = sinon.createSandbox();
      sandbox.stub(mongoose, 'connect').callsFake(async () => {
        return true;
      });
      const stubFindOne = sandbox.stub(mongoose.Model, 'findOne');
      stubFindOne
        .withArgs({ appId: 'l_appId', apiKey: 'l_apiKey' })
        .callsFake(async () => {
          return { appId: 'l_appId', apiKey: 'l_apiKey', role: 'private' };
        });
      stubFindOne
        .withArgs({ appId: 'fake_appId', apiKey: 'fake_apiKey' })
        .callsFake(async () => {
          return null;
        });
    });
    it('Finds existing user...', async function () {
      const role = await mdb.findUserCredentials('l_appId', 'l_apiKey');
      expect(role).to.eql('private');
    });
    it('Get null if no user', async function () {
      const role = await mdb.findUserCredentials('fake_appId', 'fake_apiKey');
      expect(role).to.be.null;
    });
    after('restore stubbed', function () {
      // completely restore all fakes created through the sandbox
      sandbox.restore();
    });
  });

  context('testing find User...', function () {
    let sandbox = null;
    before('stubbing', async function () {
      sandbox = sinon.createSandbox();
      sandbox.stub(mongoose, 'connect').callsFake(async () => {
        return true;
      });
      const stubFindOne = sandbox.stub(mongoose.Model, 'findOne');
      stubFindOne
        .withArgs({ appId: mdbFixtures.oneUser.appId })
        .callsFake(async () => {
          return mdbFixtures.oneUser;
        });
      stubFindOne.withArgs({ appiId: 'fakeappid' }).callsFake(async () => {
        return null;
      });
    });
    it('GET existing user...', async function () {
      const doc = await mdb.findUser(mdbFixtures.oneUser.appId);
      expect(doc).to.be.an('object').to.eql(mdbFixtures.oneUser);
    });
    it('Get null if no document', async function () {
      const doc = await mdb.findUser('fakeappid');
      expect(doc).to.be.null;
    });
    after('restore stubbed', function () {
      // completely restore all fakes created through the sandbox
      sandbox.restore();
    });
  });

  context('deleting User...', function () {
    let sandbox = null;
    before('stubbing', async function () {
      sandbox = sinon.createSandbox();
      sandbox.stub(mongoose, 'connect').callsFake(async () => {
        return true;
      });
      const stubFindOne = sandbox.stub(mongoose.Model, 'findOneAndDelete');
      stubFindOne
        .withArgs({ appId: mdbFixtures.oneUser.appId })
        .callsFake(async () => {
          return mdbFixtures.oneUser;
        });
      stubFindOne.withArgs({ appId: 'fakeappid' }).callsFake(async () => {
        return null;
      });
    });
    it('DEL existing user...', async function () {
      const res = await mdb.deleteUser(mdbFixtures.oneUser.appId);
      expect(res).to.be.true;
    });
    it('DEL returns null if no document', async function () {
      const res = await mdb.deleteUser('fakeappid');
      expect(res).to.be.false;
    });
    after('restore stubbed', function () {
      // completely restore all fakes created through the sandbox
      sandbox.restore();
    });
  });

  context('testing tileLinkedToKingpin...', function () {
    let sandbox = null;
    let tileName = '10725-37000-backend.png';
    before('stubbing', async function () {
      sandbox = sinon.createSandbox();
      sandbox.stub(mongoose, 'connect').callsFake(async () => {
        return true;
      });
      const stubFind = sandbox.stub(mongoose.Model, 'find');
      stubFind
        .withArgs({
          $or: [{ backendId: tileName }, { frontendId: tileName }],
        })
        .callsFake(async () => {
          return mdbFixtures.listOfDocuments.slice(0, 3);
        });
      stubFind
        .withArgs({
          $or: [{ backendId: 'faketilename' }, { frontendId: 'faketilename' }],
        })
        .callsFake(async () => {
          return [];
        });
    });
    it('GET used tile...', async function () {
      const doc = await mdb.tileLinkedToKingpin(tileName);
      expect(doc).to.be.an('array').of.length(3);
      expect(doc[0]).to.be.an('object').to.eql(mdbFixtures.listOfDocuments[0]);
    });
    it('Get unused tile', async function () {
      const doc = await mdb.tileLinkedToKingpin('faketilename');
      expect(doc).to.be.an('array').of.length(0);
    });
    after('restore stubbed', function () {
      // completely restore all fakes created through the sandbox
      sandbox.restore();
    });
  });
});
