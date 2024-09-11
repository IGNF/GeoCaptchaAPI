import api from '../api.js';

import sinon from 'sinon';
import { expect } from 'chai';
import mongoose from 'mongoose';

import mdb from '../../src/backend/mdb-gw.js';
import mdbFixtures from '../fixtures/mdb_fixtures.js';

//import onelogs from '../../src/utils/onelogs.js';
//onelogs.setLogLevel('debug');

describe('MDB-GW TEST SUITE', function () {
  context('testing findAll...', function () {
    let sandbox = null;
    before('stubbing', async function () {
      if (api.is_backends_mocked()) {
        sandbox = sinon.createSandbox();
        sandbox.stub(mongoose, 'connect').callsFake(async () => {
          return true;
        });
        const stubFindAll = sandbox.stub(mongoose.Model, 'find');
        stubFindAll.callsFake(async () => {
          return mdbFixtures.listOfDocuments.slice(4, 7);
        });
      }
    });
    it('Fetch docs...', async function () {
      const docs = await mdb.findAll('kingpins', 5, 3);
      expect(docs).to.be.an.instanceof(Array).to.have.lengthOf(3);
      expect(docs[0])
        .to.have.keys(
          'tileCoord',
          'name',
          'tileMatrix',
          'backendId',
          'frontendId',
          '__v',
        )
        .to.eql(mdbFixtures.listOfDocuments[4]);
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
      if (api.is_backends_mocked()) {
        // completely restore all fakes created through the sandbox
        sandbox.restore();
      }
    });
  });

  context('testing getObject...', function () {
    let sandbox = null;
    before('stubbing', async function () {
      if (api.is_backends_mocked()) {
        sandbox = sinon.createSandbox();
        sandbox.stub(mongoose, 'connect').callsFake(async () => {
          return true;
        });
        const stubFindById = sandbox.stub(mongoose.Model, 'findById');
        stubFindById
          .withArgs('5e1a0651741b255ddda996c4')
          .callsFake(async () => {
            return { content: 'ObjectId consistant and found' };
          });
        stubFindById
          .withArgs('56cb91bdc3464f14678934ca')
          .callsFake(async () => {
            return null;
          });
        stubFindById.withArgs('fakeid').callsFake(async () => {
          throw new Error('mongoose error on fakeid');
        });
      }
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
      if (api.is_backends_mocked()) {
        // completely restore all fakes created through the sandbox
        sandbox.restore();
      }
    });
  });

  context('testing findObject...', function () {
    let sandbox = null;
    before('stubbing', async function () {
      if (api.is_backends_mocked()) {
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
      }
    });
    it('GET existing document...', async function () {
      const doc = await mdb.findObject('kingpins', '570-02000');
      expect(doc).to.be.an('object').to.eql(mdbFixtures.listOfDocuments[0]);
    });
    it('Get null if no document', async function () {
      const doc = await mdb.findObject('kingpins', '570-02000ddd');
      expect(doc).to.be.null;
    });
    after('restore stubbed', function () {
      if (api.is_backends_mocked()) {
        // completely restore all fakes created through the sandbox
        sandbox.restore();
      }
    });
  });

  context('testing createObject...', function () {
    let sandbox = null;
    before('stubbing', async function () {
      if (api.is_backends_mocked()) {
        sandbox = sinon.createSandbox();
        sandbox.stub(mongoose, 'connect').callsFake(async () => {
          return true;
        });
        const stubSave = sandbox.stub(mongoose.Model.prototype, 'save');
        stubSave.callsFake(async () => {
          return mdbFixtures.listOfDocuments[0];
        });
      }
    });
    it('SAVE new document...', async function () {
      const doc = await mdb.createObject(
        'kingpins',
        mdbFixtures.listOfDocuments[0],
      );
      expect(doc).to.be.an('object').to.eql(mdbFixtures.listOfDocuments[0]);
    });
    after('restore stubbed', function () {
      if (api.is_backends_mocked()) {
        // completely restore all fakes created through the sandbox
        sandbox.restore();
      }
    });
  });

  context('testing putObject...', function () {
    let sandbox = null;
    let updateDocument = null;
    before('stubbing', async function () {
      if (api.is_backends_mocked()) {
        sandbox = sinon.createSandbox();
        sandbox.stub(mongoose, 'connect').callsFake(async () => {
          return true;
        });
        const stubFindOne = sandbox.stub(mongoose.Model, 'findOne');
        stubFindOne
          .withArgs({ name: '570-02000' }, '-_id')
          .callsFake(async () => {
            const model = await mdb.getModel('kingpins');
            return new model(mdbFixtures.listOfDocuments[0]);
          });
        stubFindOne
          .withArgs({ name: '814-03000' }, '-_id')
          .callsFake(async () => {
            return null;
          });
        const stubSave = sandbox.stub(mongoose.Model.prototype, 'save');
        stubSave.callsFake(async () => {
          return {
            ...mdbFixtures.listOfDocuments[0],
            _id: '5e1a0651741b255ddda996c4',
          };
        });
        updateDocument = mdbFixtures.listOfDocuments[0];
        updateDocument.tileMatrix = 120;
      }
    });
    it('PUT new document...', async function () {
      const doc = await mdb.putObject(
        'kingpins',
        mdbFixtures.listOfDocuments[1],
      );
      expect(doc).to.eql({
        ...mdbFixtures.listOfDocuments[0],
        _id: '5e1a0651741b255ddda996c4',
      });
    });
    it('UPDATE document', async function () {
      const doc = await mdb.putObject(
        'kingpins',
        mdbFixtures.listOfDocuments[0],
      );
      expect(doc).to.eql({
        ...updateDocument,
        _id: '5e1a0651741b255ddda996c4',
      });
    });
    after('restore stubbed', function () {
      if (api.is_backends_mocked()) {
        // completely restore all fakes created through the sandbox
        sandbox.restore();
      }
    });
  });

  context('testing deleteObject...', function () {
    let sandbox = null;
    before('stubbing', async function () {
      if (api.is_backends_mocked()) {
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
      }
    });
    it('DEL existing document...', async function () {
      const doc = await mdb.deleteObject('kingpins', '570-02000');
      expect(doc).to.be.true;
    });
    it('Get true with no existing document', async function () {
      const doc = await mdb.deleteObject('kingpins', '570-02000ddd');
      expect(doc).to.be.true;
    });
    it('GET null if collection not existing', async function () {
      const doc = await mdb.deleteObject('kingpinsddd', '570-02000dddttt');
      expect(doc).to.be.null;
    });
    after('restore stubbed', function () {
      if (api.is_backends_mocked()) {
        // completely restore all fakes created through the sandbox
        sandbox.restore();
      }
    });
  });

  context('testing deleteAllObjects...', function () {
    let sandbox = null;
    before('stubbing', async function () {
      if (api.is_backends_mocked()) {
        sandbox = sinon.createSandbox();
        sandbox.stub(mongoose, 'connect').callsFake(async () => {
          return true;
        });
        const stubDeleteAllObjects = sandbox.stub(mongoose.Model, 'deleteMany');
        stubDeleteAllObjects.withArgs({}).callsFake(async () => {
          return { ok: 1, deletedCount: 20, n: 20 };
        });
      }
    });
    it('DEL all existing document...', async function () {
      const n = await mdb.deleteAllObjects('kingpins');
      expect(n).to.eql(20);
    });
    it('GET null if collection not existing', async function () {
      const doc = await mdb.deleteObject('kingpinsddd', '570-02000dddttt');
      expect(doc).to.be.null;
    });
    after('restore stubbed', function () {
      if (api.is_backends_mocked()) {
        // completely restore all fakes created through the sandbox
        sandbox.restore();
      }
    });
  });

  context('testing getRandomObjects...', function () {
    let sandbox = null;
    before('stubbing', async function () {
      if (api.is_backends_mocked()) {
        sandbox = sinon.createSandbox();
        sandbox.stub(mongoose, 'connect').callsFake(async () => {
          return true;
        });
        const stubAggregate = sandbox.stub(mongoose.Model, 'aggregate');
        stubAggregate
          .withArgs([{ $sample: { size: 5 } }])
          .callsFake(async () => {
            return mdbFixtures.listOfDocuments.slice(4, 9);
          });
      }
    });
    it('GET random documents...', async function () {
      const docs = await mdb.getRandomObjects('kingpins', 5);
      expect(docs).to.be.an.instanceof(Array).to.be.lengthOf(5);
      expect(docs[0]).to.eql(mdbFixtures.listOfDocuments[4]);
    });
    it('Get null if no collection', async function () {
      const docs = await mdb.getRandomObjects('kingpinsddd');
      expect(docs).to.be.null;
    });
    after('restore stubbed', function () {
      if (api.is_backends_mocked()) {
        // completely restore all fakes created through the sandbox
        sandbox.restore();
      }
    });
  });

  context('testing count...', function () {
    let sandbox = null;
    before('stubbing', async function () {
      if (api.is_backends_mocked()) {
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
      }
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
      if (api.is_backends_mocked()) {
        // completely restore all fakes created through the sandbox
        sandbox.restore();
      }
    });
  });

  context('testing findUser...', function () {
    let sandbox = null;
    before('stubbing', async function () {
      if (api.is_backends_mocked()) {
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
      }
    });
    it('Finds existing user...', async function () {
      const role = await mdb.findUser('l_appId', 'l_apiKey');
      expect(role).to.eql('private');
    });
    it('Get null if no user', async function () {
      const role = await mdb.findUser('fake_appId', 'fake_apiKey');
      expect(role).to.be.null;
    });
    after('restore stubbed', function () {
      if (api.is_backends_mocked()) {
        // completely restore all fakes created through the sandbox
        sandbox.restore();
      }
    });
  });
});
