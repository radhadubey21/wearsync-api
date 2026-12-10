const express = require('express');
const db = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

// Daily totals and average heart rate for one device.
router.get('/:deviceId/daily', asyncHandler(async (req, res) => {
  const deviceId = Number(req.params.deviceId);
  const date = req.query.date || new Date().toISOString().slice(0, 10);

  if (!Number.isInteger(deviceId) || deviceId <= 0 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      Number.isNaN(Date.parse(`${date}T00:00:00Z`))) {
    return res.status(400).json({ success: false, message: 'Provide a valid deviceId and date (YYYY-MM-DD).' });
  }

  const [device] = await db.execute('SELECT id, device_name AS deviceName, user_name AS userName FROM devices WHERE id = ?', [deviceId]);
  if (!device.length) {
    return res.status(404).json({ success: false, message: 'Device not found.' });
  }

  const [rows] = await db.execute(
    `SELECT COALESCE(SUM(steps), 0) AS totalSteps,
            COALESCE(ROUND(SUM(calories_burned), 2), 0) AS totalCalories,
            ROUND(AVG(heart_rate), 1) AS averageHeartRate,
            COUNT(*) AS readingCount
     FROM readings
     WHERE device_id = ? AND DATE(recorded_at) = ?`,
    [deviceId, date]
  );

  res.json({
    success: true,
    data: { device: device[0], date, ...rows[0] }
  });
}));

module.exports = router;
