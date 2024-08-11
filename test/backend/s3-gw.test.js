import api from '../api.js';

import sinon from 'sinon';
import { expect } from 'chai';
import * as Minio from 'minio';
import s3gw from '../../src/backend/s3-gw.js';

import onelogs from '../../src/utils/onelogs.js';
onelogs.setLogLevel('debug');

/*
  findAll,
  getObject,
  putObject,
  deleteObject,
  isBucket,
*/

describe('S3-GW TEST SUITE', function () {
  context('testing isBucket...', function () {
    let sandbox = null;
    before('stubbing', async function () {
      if (api.is_backends_mocked()) {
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
      }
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
      if (api.is_backends_mocked()) {
        // completely restore all fakes created through the sandbox
        sandbox.restore();
      }
    });
  });
  context('testing findAll...', function () {
    let sandbox = null;
    before('stubbing', async function () {
      if (api.is_backends_mocked()) {
        sandbox = sinon.createSandbox();
        const stubFindAll = sandbox.stub(
          Minio.Client.prototype,
          'bucketExists',
        );
        stubBucketExists.withArgs('tiles').callsFake(async () => {
          return true;
        });
        stubBucketExists.withArgs('tilesddd').callsFake(async () => {
          return false;
        });
      }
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
      if (api.is_backends_mocked()) {
        // completely restore all fakes created through the sandbox
        sandbox.restore();
      }
    });
  });
});
