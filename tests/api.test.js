
const request = require('supertest');

// Replace the real database with a mock for testing.
jest.mock('../src/config/db', () => ({
  execute: jest.fn(),
  query: jest.fn()
}));

const db = require('../src/config/db');
const app = require('../src/app');

describe('WearSync API automated tests', () => {

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // Test 1: Health check.
  test('GET /health should return 200', async () => {
    const response = await request(app).get('/health');

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe(
      'WearSync API is running.'
    );
  });

  // Test 2: Unknown routes should return 404.
  test('Unknown routes should return 404', async () => {
    const response = await request(app).get('/unknown-route');

    expect(response.statusCode).toBe(404);
    expect(response.body.success).toBe(false);
  });

  // Test 3: Reject a device name containing only spaces.
  test('POST /api/devices should reject an empty device name', async () => {
    const response = await request(app)
      .post('/api/devices')
      .send({
        deviceName: '   ',
        deviceType: 'smartwatch',
        userName: 'Radha'
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
    expect(db.execute).not.toHaveBeenCalled();
  });

  // Test 4: Register a valid device.
  test('POST /api/devices should register a valid device', async () => {
    db.execute
      .mockResolvedValueOnce([{ insertId: 42 }])
      .mockResolvedValueOnce([[
        {
          id: 42,
          deviceName: 'WearSync Test Watch',
          deviceType: 'smartwatch',
          userName: 'Radha'
        }
      ]]);

    const response = await request(app)
      .post('/api/devices')
      .send({
        deviceName: 'WearSync Test Watch',
        deviceType: 'smartwatch',
        userName: 'Radha'
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.id).toBe(42);
    expect(db.execute).toHaveBeenCalledTimes(2);
  });

  // Test 5: Reject negative step counts.
  test('POST /api/readings should reject negative steps', async () => {
    const response = await request(app)
      .post('/api/readings')
      .send({
        deviceId: 1,
        steps: -100,
        heartRate: 75,
        caloriesBurned: 20
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
    expect(db.execute).not.toHaveBeenCalled();
  });

  // Test 6: Reject impossible dates.
  test('GET /api/readings should reject an impossible date', async () => {
    const response = await request(app)
      .get('/api/readings')
      .query({ date: '2026-02-30' });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
    expect(db.execute).not.toHaveBeenCalled();
  });

  // Test 7: Reject a limit greater than 100.
  test('GET /api/readings should reject a limit above 100', async () => {
    const response = await request(app)
      .get('/api/readings')
      .query({ limit: 150 });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
    expect(db.execute).not.toHaveBeenCalled();
  });

  // Test 8: Reject an impossible summary date.
  test('Daily summary should reject an impossible date', async () => {
    const response = await request(app)
      .get('/api/summary/1/daily')
      .query({ date: '2026-02-30' });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
    expect(db.execute).not.toHaveBeenCalled();
  });

});
