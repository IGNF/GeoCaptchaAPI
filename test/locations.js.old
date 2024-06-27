// import mongoose from 'mongoose';
// import locations from '../src/routes/locations.js';
import * as chaiModule from 'chai';
import chaiHttp from 'chai-http';
import app from '../src/app.js';

// const should = chai.should();
const chai = chaiModule.use(chaiHttp);

const path = '/api/v1';

// id objet créé
let idObject = 0;

// objet test
const nantes = {
  name: 'Nantes',
  x: 47.216595,
  y: -1.553642,
  ids: ['Nantes-01.png', 'Nantes-02.png', 'Nantes-03.png', 'Nantes-04.png'],
  hashes: [
    '97176773ad2a473fd25b90b8005ca4bb823c1c2068259fab1105993ac835776f',
    '09c1e1407f02342b41f00a9d80327f009abc9c3a320cf3d67a14f7504c2f1c7d',
    'd94654bc44f09780c9934bbe78ac23850893482a6e85de5ed390dd8cd20e2b12',
    '8a0c5e5b3c08b7804aa0914b57cf7f486a6468ba2e34c6c7a51d278484eafc6a',
  ],
  context: 'Nantes-context.png',
  hashContext:
    '93174172ba7a92a8db0f0ac2a147de555b1ecd23370cf216ac6717e5a6cb9e05',
};

const nantesBis = {
  name: 'Nantes',
  x: 47.216595,
  y: -1.553642,
  ids: [
    'NantesBis-01.png',
    'NantesBis-02.png',
    'NantesBis-03.png',
    'NantesBis-04.png',
  ],
  hashes: [
    '97176773ad2a473fd25b90b8005ca4bb823c1c2068259fab1105993ac835776f',
    '09c1e1407f02342b41f00a9d80327f009abc9c3a320cf3d67a14f7504c2f1c7d',
    'd94654bc44f09780c9934bbe78ac23850893482a6e85de5ed390dd8cd20e2b12',
    '8a0c5e5b3c08b7804aa0914b57cf7f486a6468ba2e34c6c7a51d278484eafc6a',
  ],
  context: 'NantesBis-context.png',
  hashContext:
    '93174172ba7a92a8db0f0ac2a147de555b1ecd23370cf216ac6717e5a6cb9e05',
};

describe('Test Locations CRUD functions', function () {
  describe('/DELETE all locations', function () {
    it('it should remove all items in locations collection', function (done) {
      chai
        .request(app)
        .delete(`${path}/locations`)
        .end((err, res) => {
          res.should.have.status(200);
          done();
        });
    });
  });

  describe('/POST locations', function () {
    it('it POST a location ', function (done) {
      chai
        .request(app)
        .post(`${path}/locations`)
        .send(nantes)
        .end((err, res) => {
          res.should.have.status(200);
          res.body.should.be.a('object');
          res.body.should.have.property('msg');
          res.body.should.have.property('msg').eql('upload success');
          res.body.should.have.property('id');
          idObject = res.body.id;
          done();
        });
    });
  });

  describe('/GET locations', function () {
    it('it should not GET >20 locations', function (done) {
      chai
        .request(app)
        .get(`${path}/locations?firstObject=12&nbObjects=400`)
        .end((err, res) => {
          res.should.have.status(403);
          res.body.should.be.a('object');
          res.body.should.have.property('msg');
          res.body.should.have
            .property('msg')
            .eql('parameter nbObjects not in 1..20');
          done();
        });
    });

    it('it should GET no locations in 12:10', function (done) {
      chai
        .request(app)
        .get(`${path}/locations?firstObject=12&nbObjects=10`)
        .end((err, res) => {
          res.should.have.status(200);
          res.body.should.be.a('object');
          res.body.should.have.property('msg');
          res.body.should.have.property('msg').eql('nbObjects: 0');
          res.body.should.have.property('locations');
          res.body.should.have.property('locations').eql([]);
          done();
        });
    });

    it('it should GET one locations', function (done) {
      chai
        .request(app)
        .get(`${path}/locations?firstObject=1&nbObjects=10`)
        .end((err, res) => {
          res.should.have.status(200);
          res.body.should.be.a('object');
          res.body.should.have.property('msg');
          res.body.should.have.property('msg').eql('nbObjects: 1');
          res.body.should.have.property('locations');
          res.body.should.have.nested
            .property('locations[0].name')
            .eql('Nantes');
          done();
        });
    });
  });

  describe('/GET/:id location', function () {
    it('it should GET a location by the given id', function (done) {
      chai
        .request(app)
        .get(`${path}/locations/${idObject}`)
        .end((err, res) => {
          res.should.have.status(200);
          res.body.should.be.a('object');
          res.body.should.have.property('name').eql(nantes.name);
          res.body.should.have.property('x').eql(nantes.x);
          res.body.should.have.property('y').eql(nantes.y);
          res.body.should.have.property('ids').eql(nantes.ids);
          res.body.should.have.property('hashes').eql(nantes.hashes);
          res.body.should.have.property('context').eql(nantes.context);
          res.body.should.have.property('hashContext').eql(nantes.hashContext);
          done();
        });
    });
  });

  describe('/POST update locations', function () {
    it('it POST a location updated for name: nantes', function (done) {
      chai
        .request(app)
        .post(`${path}/locations`)
        .send(nantesBis)
        .end((err, res) => {
          res.should.have.status(200);
          res.body.should.be.a('object');
          res.body.should.have.property('msg');
          res.body.should.have.property('msg').eql('upload success');
          res.body.should.have.property('id').eql(idObject);
          done();
        });
    });

    it('it should have been upgraded to nantesBis', function (done) {
      chai
        .request(app)
        .get(`${path}/locations/${idObject}`)
        .end((err, res) => {
          res.should.have.status(200);
          res.body.should.be.a('object');
          res.body.should.have.property('name').eql(nantesBis.name);
          res.body.should.have.property('x').eql(nantesBis.x);
          res.body.should.have.property('y').eql(nantesBis.y);
          res.body.should.have.property('ids').eql(nantesBis.ids);
          res.body.should.have.property('hashes').eql(nantesBis.hashes);
          res.body.should.have.property('context').eql(nantesBis.context);
          res.body.should.have
            .property('hashContext')
            .eql(nantesBis.hashContext);
          done();
        });
    });
  });

  describe('/DELETE/:id location', function () {
    it('it should not DELETE a location given a fake id', function (done) {
      const idBidon = `${idObject.substring(12, 24)}${idObject.substring(0, 12)}`;
      chai
        .request(app)
        .delete(`${path}/locations/${idBidon}`)
        .end((err, res) => {
          res.should.have.status(404);
          done();
        });
    });

    it('it should DELETE a location given the id', function (done) {
      chai
        .request(app)
        .delete(`${path}/locations/${idObject}`)
        .end((err, res) => {
          res.should.have.status(200);
          res.body.should.be.a('object');
          res.body.should.have.property('msg').eql('location deleted');
          res.body.should.have.property('id').eql(idObject);
          done();
        });
    });
  });
});
