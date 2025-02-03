import sinon from 'sinon';
import { expect } from 'chai';
import { Buffer } from 'buffer';
import sharp from 'sharp';
import * as Minio from 'minio';
import s3gw from '../../src/backend/s3-gw.js';
import s3Fixtures from '../fixtures/s3_fixtures.js';
import { createReadStream, readFileSync } from 'node:fs';

//import util from 'util';
//import onelogs from '../../src/utils/onelogs.js';
//onelogs.setLogLevel('debug');

describe('S3-GW TEST SUITE', function () {
  context('testing isBucket...', function () {
    let sandbox = null;
    before('stubbing', async function () {
      sandbox = sinon.createSandbox();
      const stubBucketExists = sandbox.stub(
        Minio.Client.prototype,
        'bucketExists',
      );
      stubBucketExists.withArgs('tiles').callsFake(async () => {
        return true;
      });
      stubBucketExists.withArgs('tilesddd').callsFake(async () => {
        return false;
      });
    });
    it('Bucket tiles exists', async function () {
      const b = await s3gw.isBucket('tiles');
      expect(b).to.be.true;
    });
    it('Bucket tilesddd not exists', async function () {
      const b = await s3gw.isBucket('sessionsddd');
      expect(b).to.be.false;
    });
    after('restore stubbed', function () {
      // completely restore all fakes created through the sandbox
      sandbox.restore();
    });
  });
  context('testing objectExists...', function () {
    let sandbox = null;
    before('stubbing', async function () {
      sandbox = sinon.createSandbox();
      const stubObjectExists = sandbox.stub(
        Minio.Client.prototype,
        'statObject',
      );
      stubObjectExists
        .withArgs('tiles', s3Fixtures.statObject.id)
        .callsFake(async () => {
          return true;
        });
      stubObjectExists.withArgs('tiles', 'fake.png').callsFake(async () => {
        return false;
      });
    });
    it('with available object, responds true...', async function () {
      const b = await s3gw.objectExists(s3Fixtures.statObject.id);
      expect(b).to.be.true;
    });
    it('with non existing object, responds false...', async function () {
      const b = await s3gw.objectExists('fake.png');
      expect(b).to.be.false;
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
      const stubFindAll = sandbox.stub(Minio.Client.prototype, 'listObjectsV2');
      stubFindAll.callsFake(async () => {
        return s3Fixtures.listOfTiles;
      });
    });
    it('Fetch objs...', async function () {
      const objs = await s3gw.findAll(4, 3);
      //onelogs.msg('debug', `objs fetched: ${util.inspect(objs)}`);
      expect(objs).to.be.an.instanceof(Array).to.have.lengthOf(3);
      expect(objs[0])
        .to.have.keys('name', 'lastModified', 'etag', 'size')
        .to.eql(s3Fixtures.listOfTiles[3]);
    });
    it('controls firstobject is not 0', async function () {
      const b = await s3gw.findAll(0, 3);
      expect(b).to.be.null;
    });
    it('controls firstobject is not negative', async function () {
      const b = await s3gw.findAll(-10, 3);
      expect(b).to.be.null;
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
      const stubGetObject = sandbox.stub(Minio.Client.prototype, 'getObject');
      stubGetObject.withArgs('tiles', 'test.png').callsFake(async () => {
        return createReadStream('./test/fixtures/test.png');
      });
      stubGetObject.withArgs('tiles', 'testddd.png').callsFake(async () => {
        throw new Error('no object');
      });
    });
    it('Fetch png...', async function () {
      const buffer = await s3gw.getObject('test.png');
      if (!Buffer.isBuffer(buffer)) {
        throw new Error('S3 / getObject is not a Buffer');
      }
      try {
        const md = await sharp(buffer).metadata();
        //onelogs.msg('debug', `md : ${util.inspect(md)}`);
        expect(md)
          .to.be.an('object')
          .to.include({ format: 'png' })
          .to.include({ width: 361 })
          .to.include({ height: 361 });
      }
      catch (error) {
        throw new Error(`Fetch png error: ${error}`);
      }
    });
    it('Get null if object not exists', async function () {
      const res = await s3gw.getObject('testddd.png');
      expect(res).to.be.null;
    });
    after('restore stubbed', function () {
      // completely restore all fakes created through the sandbox
      sandbox.restore();
    });
  });

  context('testing putObject...', function () {
    let sandbox = null;
    const resp = {
      etag: 'c0212f01fd04b3e85c9a245cd8e1e98d',
      versionId: '1723535645.648776',
    };
    before('stubbing', async function () {
      sandbox = sinon.createSandbox();
      const stubPutObject = sandbox.stub(Minio.Client.prototype, 'putObject');
      stubPutObject.callsFake(async () => {
        return resp;
      });
    });
    it('PUT png...', async function () {
      try {
        const data = readFileSync('./test/fixtures/test.png');
        const obj = await s3gw.putObject('test.png', data);
        expect(obj).to.be.an('object').to.eql(resp);
      }
      catch (error) {
        throw new Error(`PUT png error: ${error}`);
      }
    });
    after('restore stubbed', function () {
      // completely restore all fakes created through the sandbox
      sandbox.restore();
    });
  });

  context('testing deleteObject...', function () {
    let sandbox = null;
    before('stubbing', async function () {
      sandbox = sinon.createSandbox();
      const stubDelObject = sandbox.stub(
        Minio.Client.prototype,
        'removeObject',
      );
      stubDelObject.withArgs('tiles', 'test.png').callsFake(async () => {
        return true;
      });
      stubDelObject.withArgs('tiles', 'testddd.png').callsFake(async () => {
        throw new Error('no object with id : testddd.png');
      });
    });
    it('Get true if png deleted or not found...', async function () {
      const res = await s3gw.deleteObject('test.png');
      expect(res).to.be.true;
    });
    it('Get false if S3 Error', async function () {
      const res = await s3gw.deleteObject('testddd.png');
      expect(res).to.be.false;
    });
    after('restore stubbed', function () {
      // completely restore all fakes created through the sandbox
      sandbox.restore();
    });
  });
});
