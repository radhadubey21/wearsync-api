const express = require('express');
const db = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

// Ingest one wearable reading.
router.post('/', asyncHandler(async (req, res) => {
  const { deviceId, steps = 0, heartRate = null, caloriesBurned = 0, recordedAt } = req.body;

  const parsedDeviceId = Number(deviceId);
  const parsedSteps = Number(steps);
  const parsedHeartRate = heartRate === null ? null : Number(heartRate);
  const parsedCalories = Number(caloriesBurned);
  const timestamp = recordedAt ? new Date(recordedAt) : new Date();

  if (!Number.isInteger(parsedDeviceId) || parsedDeviceId <= 0 ||
      !Number.isInteger(parsedSteps) || parsedSteps < 0 ||
      (parsedHeartRate !== null && (!Number.isInteger(parsedHeartRate) || parsedHeartRate < 30 || parsedHeartRate > 220)) ||
      !Number.isFinite(parsedCalories) || parsedCalories < 0 ||
      Number.isNaN(timestamp.getTime())) {
    return res.status(400).json({
      success: false,
      message: 'Invalid reading. Check deviceId, steps, heartRate (30–220), caloriesBurned and recordedAt.'
    });
  }

  const [device] = await db.execute('SELECT id FROM devices WHERE id = ?', [parsedDeviceId]);
  if (!device.length) {
    return res.status(404).json({ success: false, message: 'Device not found.' });
  }

  const [result] = await db.execute(
    `INSERT INTO readings (device_id, steps, heart_rate, calories_burned, recorded_at)
     VALUES (?, ?, ?, ?, ?)`,
    [parsedDeviceId, parsedSteps, parsedHeartRate, parsedCalories, timestamp]
  );

  const [rows] = await db.execute(
    `SELECT id, device_id AS deviceId, steps, heart_rate AS heartRate,
            calories_burned AS caloriesBurned, recorded_at AS recordedAt
     FROM readings WHERE id = ?`,
    [result.insertId]
  );

  res.status(201).json({ success: true, data: rows[0] });
}));

// Retrieve readings, optionally filtered by device and date.
router.get('/', asyncHandler(async (req, res) => {
  const { deviceId, date, limit = '50' } = req.query;
  const safeLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 50, 1), 100);
  const conditions = [];
  const params = [];

  if (deviceId !== undefined) {
    const id = Number(deviceId);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'deviceId must be a positive integer.' });
    }
    conditions.push('device_id = ?');
    params.push(id);
  }

  if (date !== undefined) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) {
      return res.status(400).json({ success: false, message: 'date must use YYYY-MM-DD format.' });
    }
    conditions.push('DATE(recorded_at) = ?');
    params.push(date);
  }

  params.push(safeLimit);
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await db.execute(
    `SELECT id, device_id AS deviceId, steps, heart_rate AS heartRate,
            calories_burned AS caloriesBurned, recorded_at AS recordedAt
     FROM readings ${where}
     ORDER BY recorded_at DESC LIMIT ?`,
    params
  );

  res.json({ success: true, count: rows.length, data: rows });
}));

module.exports = router;
