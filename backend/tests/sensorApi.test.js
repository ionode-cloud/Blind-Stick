const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

process.env.USE_MEMORY_DB = 'true';
process.env.NODE_ENV = 'test';

const { connectDB, disconnectDB } = require('../config/db');
const SensorData = require('../models/SensorData');
const { app } = require('../server');

describe('Blind Stick Monitoring System API', () => {
  let createdRecordId;

  before(async () => {
    await connectDB();
  });

  after(async () => {
    await disconnectDB();
  });

  it('GET /api/health returns database status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.database.state, 'connected');
  });

  it('validates sensor bounds and rejects invalid coordinates', async () => {
    const badLat = await request(app).post('/api/data').send({
      spo2: 98,
      pulseRate: 78,
      temperature: 36.8,
      latitude: 120,
      longitude: 85.8245,
    });
    assert.equal(badLat.status, 400);

    const badSpo2 = await request(app).post('/api/data').send({
      spo2: 150,
      pulseRate: 78,
      temperature: 36.8,
      latitude: 20.2961,
      longitude: 85.8245,
    });
    assert.equal(badSpo2.status, 400);

    const zeroGps = await request(app).post('/api/data').send({
      spo2: 98,
      pulseRate: 78,
      temperature: 36.8,
      latitude: 0,
      longitude: 0,
    });
    assert.equal(zeroGps.status, 400);
  });

  it('creates sensor record and fetches latest', async () => {
    const createRes = await request(app).post('/api/data').send({
      spo2: 98,
      pulseRate: 78,
      temperature: 36.8,
      latitude: 20.2961,
      longitude: 85.8245,
      sos: false,
      fallDetected: false,
    });

    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.data.spo2, 98);
    assert.equal(createRes.body.alertsTriggered.length, 0);
    createdRecordId = createRes.body.data._id;

    const latestRes = await request(app).get('/api/data/latest');
    assert.equal(latestRes.status, 200);
    assert.equal(latestRes.body.data._id, createdRecordId);
  });

  it('deduplicates continuous SOS alerts until SOS resets to false', async () => {
    const sos1 = await request(app).post('/api/data').send({
      spo2: 94,
      pulseRate: 110,
      temperature: 37.1,
      latitude: 20.2965,
      longitude: 85.825,
      sos: true,
      fallDetected: false,
    });
    assert.equal(sos1.status, 201);
    assert.equal(sos1.body.alertsTriggered.length, 1);
    assert.equal(sos1.body.alertsTriggered[0].type, 'SOS');

    // Continuous SOS=true should NOT generate a duplicate alert
    const sos2 = await request(app).post('/api/data').send({
      spo2: 94,
      pulseRate: 112,
      temperature: 37.1,
      latitude: 20.2966,
      longitude: 85.8251,
      sos: true,
      fallDetected: false,
    });
    assert.equal(sos2.status, 201);
    assert.equal(sos2.body.alertsTriggered.length, 0);

    // Fall detected transitions false -> true and triggers a FALL alert
    const fallRes = await request(app).post('/api/data').send({
      spo2: 95,
      pulseRate: 105,
      temperature: 37.0,
      latitude: 20.2968,
      longitude: 85.8253,
      sos: false,
      fallDetected: true,
    });
    assert.equal(fallRes.status, 201);
    assert.equal(fallRes.body.alertsTriggered.length, 1);
    assert.equal(fallRes.body.alertsTriggered[0].type, 'FALL');

    const alertsList = await request(app).get('/api/alerts');
    assert.equal(alertsList.status, 200);
    assert.equal(alertsList.body.data.length, 2);

    const ackRes = await request(app).patch(
      `/api/alerts/${alertsList.body.data[0]._id}/acknowledge`
    );
    assert.equal(ackRes.status, 200);
    assert.equal(ackRes.body.data.acknowledged, true);
  });

  it('supports filtering, pagination, and full export queries', async () => {
    const sosOnly = await request(app).get('/api/data?sos=true');
    assert.equal(sosOnly.status, 200);
    assert.equal(sosOnly.body.data.length, 2);

    const paged = await request(app).get('/api/data?page=1&limit=2');
    assert.equal(paged.status, 200);
    assert.equal(paged.body.data.length, 2);
    assert.equal(paged.body.pagination.total, 4);

    const allRes = await request(app).get('/api/data?all=true');
    assert.equal(allRes.status, 200);
    assert.equal(allRes.body.data.length, 4);
  });

  it('updates and deletes individual sensor records', async () => {
    const putRes = await request(app)
      .put(`/api/data/${createdRecordId}`)
      .send({ spo2: 99, pulseRate: 76 });
    assert.equal(putRes.status, 200);
    assert.equal(putRes.body.data.spo2, 99);

    const deleteRes = await request(app).delete(`/api/data/${createdRecordId}`);
    assert.equal(deleteRes.status, 200);

    const getDeleted = await request(app).get(`/api/data/${createdRecordId}`);
    assert.equal(getDeleted.status, 404);
  });

  it('excludes legacy (0, 0) GPS records from list and latest endpoints', async () => {
    const zeroDoc = await SensorData.create({
      spo2: 98,
      pulseRate: 75,
      temperature: 36.7,
      latitude: 0,
      longitude: 0,
    });

    const listRes = await request(app).get('/api/data?all=true');
    assert.equal(listRes.status, 200);
    assert.equal(
      listRes.body.data.some((r) => r._id === String(zeroDoc._id)),
      false
    );

    const latestRes = await request(app).get('/api/data/latest');
    assert.equal(latestRes.status, 200);
    assert.notEqual(latestRes.body.data?._id, String(zeroDoc._id));
  });
});
