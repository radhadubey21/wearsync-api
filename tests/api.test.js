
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

  // Test 9: Successfully submit a wearable reading.
  test('POST /api/readings should save a valid reading', async () => {
    db.execute
      .mockResolvedValueOnce([[{ id: 42 }]])
      .mockResolvedValueOnce([{ insertId: 99 }])
      .mockResolvedValueOnce([[
        {
          id: 99,
          deviceId: 42,
          steps: 2500,
          heartRate: 78,
          caloriesBurned: 120.5
        }
      ]]);

    const response = await request(app)
      .post('/api/readings')
      .send({
        deviceId: 42,
        steps: 2500,
        heartRate: 78,
        caloriesBurned: 120.5
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.id).toBe(99);
    expect(db.execute).toHaveBeenCalledTimes(3);
  });

  // Test 10: Reject readings for a device that does not exist.
  test('POST /api/readings should return 404 for an unknown device', async () => {
    db.execute.mockResolvedValueOnce([[]]);

    const response = await request(app)
      .post('/api/readings')
      .send({
        deviceId: 999,
        steps: 1000,
        heartRate: 75,
        caloriesBurned: 20
      });

    expect(response.statusCode).toBe(404);
    expect(response.body.success).toBe(false);
    expect(db.execute).toHaveBeenCalledTimes(1);
  });

  // Test 11: Successfully list registered devices.
  test('GET /api/devices should return registered devices', async () => {
    db.execute.mockResolvedValueOnce([[
      {
        id: 42,
        deviceName: 'WearSync Test Watch',
        deviceType: 'smartwatch',
        userName: 'Radha',
        readingCount: 5
      }
    ]]);

    const response = await request(app).get('/api/devices');

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.count).toBe(1);
    expect(response.body.data[0].deviceName).toBe(
      'WearSync Test Watch'
    );
  });

  // Test 12: Successfully retrieve readings.
  
test('GET /api/readings should return saved readings', async () => {
  db.execute
    .mockResolvedValueOnce([[
      { totalRecords: 1 }
    ]])
    .mockResolvedValueOnce([[
      {
        id: 99,
        deviceId: 42,
        steps: 2500,
        heartRate: 78,
        caloriesBurned: 120.5
      }
    ]]);

  const response = await request(app)
    .get('/api/readings')
    .query({ deviceId: 42, limit: 10 });

  expect(response.statusCode).toBe(200);
  expect(response.body.success).toBe(true);
  expect(response.body.count).toBe(1);
  expect(response.body.data[0].deviceId).toBe(42);

  expect(response.body.pagination.currentPage).toBe(1);
  expect(response.body.pagination.pageSize).toBe(10);
  expect(response.body.pagination.totalRecords).toBe(1);
  expect(response.body.pagination.totalPages).toBe(1);

  expect(db.execute).toHaveBeenCalledTimes(2);
});


  // Test 13: Successfully calculate a daily summary.
  test('GET /api/summary/:deviceId/daily should return daily statistics', async () => {
    db.execute
      .mockResolvedValueOnce([[
        {
          id: 42,
          deviceName: 'WearSync Test Watch',
          userName: 'Radha'
        }
      ]])
      .mockResolvedValueOnce([[
        {
          totalSteps: 8500,
          totalCalories: 320.5,
          averageHeartRate: 78,
          readingCount: 4
        }
      ]]);

    const response = await request(app)
      .get('/api/summary/42/daily')
      .query({ date: '2026-12-11' });

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.totalSteps).toBe(8500);
    expect(response.body.data.totalCalories).toBe(320.5);
    expect(response.body.data.readingCount).toBe(4);
    expect(db.execute).toHaveBeenCalledTimes(2);
  });

  // Test 14: Reject an invalid page number.
  test('GET /api/readings should reject page zero', async () => {
    const response = await request(app)
      .get('/api/readings')
      .query({ page: 0 });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
    expect(db.execute).not.toHaveBeenCalled();
  });

  // Test 15: Reject an incomplete date range.
  test('GET /api/readings should reject an incomplete date range', async () => {
    const response = await request(app)
      .get('/api/readings')
      .query({ startDate: '2026-12-01' });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
    expect(db.execute).not.toHaveBeenCalled();
  });

  // Test 16: Reject a reversed date range.
  test('GET /api/readings should reject a reversed date range', async () => {
    const response = await request(app)
      .get('/api/readings')
      .query({
        startDate: '2026-12-11',
        endDate: '2026-12-01'
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
    expect(db.execute).not.toHaveBeenCalled();
  });

  // Test 17: Retrieve readings using a valid date range.
  test('GET /api/readings should accept a valid date range', async () => {
    db.execute
      .mockResolvedValueOnce([[
        { totalRecords: 2 }
      ]])
      .mockResolvedValueOnce([[
        {
          id: 99,
          deviceId: 42,
          steps: 2500,
          heartRate: 78,
          caloriesBurned: 120.5
        }
      ]]);

    const response = await request(app)
      .get('/api/readings')
      .query({
        deviceId: 42,
        startDate: '2026-12-01',
        endDate: '2026-12-11',
        page: 1,
        limit: 1
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.pagination.totalRecords).toBe(2);
    expect(response.body.pagination.totalPages).toBe(2);
    expect(response.body.pagination.hasNextPage).toBe(true);
    expect(response.body.pagination.hasPreviousPage).toBe(false);
    expect(db.execute).toHaveBeenCalledTimes(2);
  });

  test('GET /api/devices/:id returns a device', async () => {
    db.execute.mockResolvedValueOnce([[
      {
        id: 1,
        deviceName: 'Noise ColorFit',
        deviceType: 'smartwatch',
        userName: 'Radha'
      }
    ]]);

    const response = await request(app).get('/api/devices/1');

    expect(response.statusCode).toBe(200);
    expect(response.body.data.deviceName).toBe('Noise ColorFit');
  });

  test('GET /api/devices/:id returns 404 for unknown device', async () => {
    db.execute.mockResolvedValueOnce([[]]);

    const response = await request(app).get('/api/devices/999');

    expect(response.statusCode).toBe(404);
  });

  test('GET /api/devices/:id rejects invalid ID', async () => {
    const response = await request(app).get('/api/devices/abc');

    expect(response.statusCode).toBe(400);
  });

  test('PUT /api/devices/:id updates a device', async () => {
    db.execute
  .mockResolvedValueOnce([[{ id: 1 }]])
  .mockResolvedValueOnce([{ affectedRows: 1 }])
  .mockResolvedValueOnce([[
    {
      id: 1,
      deviceName: 'Updated Noise Watch',
      deviceType: 'smartwatch',
      userName: 'Radha'
    }
  ]]);

    const response = await request(app)
      .put('/api/devices/1')
      .send({
        deviceName: 'Updated Noise Watch',
        deviceType: 'smartwatch',
        userName: 'Radha'
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.data.deviceName).toBe('Updated Noise Watch');
  });

  test('PUT /api/devices/:id returns 404 for unknown device', async () => {
    db.execute.mockResolvedValueOnce([[]]);

    const response = await request(app)
      .put('/api/devices/999')
      .send({
        deviceName: 'Test Watch',
        deviceType: 'smartwatch',
        userName: 'Radha'
      });

    expect(response.statusCode).toBe(404);
  });

  test('PUT /api/devices/:id rejects invalid device details', async () => {
    const response = await request(app)
      .put('/api/devices/1')
      .send({
        deviceName: '   ',
        deviceType: 'smartwatch',
        userName: 'Radha'
      });

    expect(response.statusCode).toBe(400);
  });

  test('DELETE /api/devices/:id deletes a device', async () => {
    db.execute.mockResolvedValueOnce([{ affectedRows: 1 }]);

    const response = await request(app).delete('/api/devices/1');

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
  });

  test('DELETE /api/devices/:id returns 404 for unknown device', async () => {
    db.execute.mockResolvedValueOnce([{ affectedRows: 0 }]);

    const response = await request(app).delete('/api/devices/999');

    expect(response.statusCode).toBe(404);
  });

  test('DELETE /api/devices/:id rejects invalid ID', async () => {
    const response = await request(app).delete('/api/devices/abc');

    expect(response.statusCode).toBe(400);
  });

});
