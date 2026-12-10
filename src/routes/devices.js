const express = require('express');
const db = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

// Register a simulated wearable device.
router.post('/', asyncHandler(async (req, res) => {
  const { deviceName, deviceType = 'smartwatch', userName } = req.body;

  if (!deviceName || !userName ||
      typeof deviceName !== 'string' || typeof userName !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'deviceName and userName are required strings.'
    });
  }

  const [result] = await db.execute(
    'INSERT INTO devices (device_name, device_type, user_name) VALUES (?, ?, ?)',
    [deviceName.trim(), deviceType, userName.trim()]
  );

  const [rows] = await db.execute(
    'SELECT id, device_name AS deviceName, device_type AS deviceType, user_name AS userName, created_at AS createdAt FROM devices WHERE id = ?',
    [result.insertId]
  );

  res.status(201).json({ success: true, data: rows[0] });
}));

// List registered devices.
router.get('/', asyncHandler(async (req, res) => {
  const [rows] = await db.execute(
    `SELECT d.id, d.device_name AS deviceName, d.device_type AS deviceType,
            d.user_name AS userName, d.created_at AS createdAt,
            COUNT(r.id) AS readingCount
     FROM devices d
     LEFT JOIN readings r ON r.device_id = d.id
     GROUP BY d.id
     ORDER BY d.created_at DESC`
  );
  res.json({ success: true, count: rows.length, data: rows });
}));

module.exports = router;
