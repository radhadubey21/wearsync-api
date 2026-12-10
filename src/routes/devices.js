
const express = require('express');
const db = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const {
  isNonEmptyString,
  isPositiveInteger
} = require('../utils/validation');

const router = express.Router();

// Register a simulated wearable device.
router.post('/', asyncHandler(async (req, res) => {
  const {
    deviceName,
    deviceType = 'smartwatch',
    userName
  } = req.body;

  if (!isNonEmptyString(deviceName, 100)) {
    return res.status(400).json({
      success: false,
      message: 'deviceName must be a non-empty string of at most 100 characters.'
    });
  }

  if (!isNonEmptyString(userName, 100)) {
    return res.status(400).json({
      success: false,
      message: 'userName must be a non-empty string of at most 100 characters.'
    });
  }

  if (!isNonEmptyString(deviceType, 50)) {
    return res.status(400).json({
      success: false,
      message: 'deviceType must be a non-empty string of at most 50 characters.'
    });
  }

  const [result] = await db.execute(
    `INSERT INTO devices (device_name, device_type, user_name)
     VALUES (?, ?, ?)`,
    [deviceName.trim(), deviceType.trim(), userName.trim()]
  );

  const [rows] = await db.execute(
    `SELECT id, device_name AS deviceName,
            device_type AS deviceType,
            user_name AS userName,
            created_at AS createdAt
     FROM devices WHERE id = ?`,
    [result.insertId]
  );

  res.status(201).json({
    success: true,
    data: rows[0]
  });
}));

// List all registered devices.
router.get('/', asyncHandler(async (req, res) => {
  const [rows] = await db.execute(
    `SELECT d.id, d.device_name AS deviceName,
            d.device_type AS deviceType,
            d.user_name AS userName,
            d.created_at AS createdAt,
            COUNT(r.id) AS readingCount
     FROM devices d
     LEFT JOIN readings r ON r.device_id = d.id
     GROUP BY d.id
     ORDER BY d.created_at DESC`
  );

  res.json({
    success: true,
    count: rows.length,
    data: rows
  });
}));

// Retrieve one device by ID.
router.get('/:id', asyncHandler(async (req, res) => {
  const deviceId = Number(req.params.id);

  if (!isPositiveInteger(deviceId)) {
    return res.status(400).json({
      success: false,
      message: 'Device ID must be a positive integer.'
    });
  }

  const [rows] = await db.execute(
    `SELECT id, device_name AS deviceName,
            device_type AS deviceType,
            user_name AS userName,
            created_at AS createdAt
     FROM devices
     WHERE id = ?`,
    [deviceId]
  );

  if (rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Device not found.'
    });
  }

  res.json({
    success: true,
    data: rows[0]
  });
}));

// Update an existing device.
router.put('/:id', asyncHandler(async (req, res) => {
  const deviceId = Number(req.params.id);

  if (!isPositiveInteger(deviceId)) {
    return res.status(400).json({
      success: false,
      message: 'Device ID must be a positive integer.'
    });
  }

  const { deviceName, deviceType, userName } = req.body;

  if (!isNonEmptyString(deviceName, 100)) {
    return res.status(400).json({
      success: false,
      message: 'deviceName must be a non-empty string of at most 100 characters.'
    });
  }

  if (!isNonEmptyString(userName, 100)) {
    return res.status(400).json({
      success: false,
      message: 'userName must be a non-empty string of at most 100 characters.'
    });
  }

  if (!isNonEmptyString(deviceType, 50)) {
    return res.status(400).json({
      success: false,
      message: 'deviceType must be a non-empty string of at most 50 characters.'
    });
  }

  const [existing] = await db.execute(
    'SELECT id FROM devices WHERE id = ?',
    [deviceId]
  );

  if (existing.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Device not found.'
    });
  }

  await db.execute(
    `UPDATE devices
     SET device_name = ?, device_type = ?, user_name = ?
     WHERE id = ?`,
    [
      deviceName.trim(),
      deviceType.trim(),
      userName.trim(),
      deviceId
    ]
  );

  const [rows] = await db.execute(
    `SELECT id, device_name AS deviceName,
            device_type AS deviceType,
            user_name AS userName,
            created_at AS createdAt
     FROM devices
     WHERE id = ?`,
    [deviceId]
  );

  res.json({
    success: true,
    message: 'Device updated successfully.',
    data: rows[0]
  });
}));

// Delete a device by ID.
router.delete('/:id', asyncHandler(async (req, res) => {
  const deviceId = Number(req.params.id);

  if (!isPositiveInteger(deviceId)) {
    return res.status(400).json({
      success: false,
      message: 'Device ID must be a positive integer.'
    });
  }

  const [result] = await db.execute(
    'DELETE FROM devices WHERE id = ?',
    [deviceId]
  );

  if (result.affectedRows === 0) {
    return res.status(404).json({
      success: false,
      message: 'Device not found.'
    });
  }

  res.json({
    success: true,
    message: 'Device and its associated readings deleted successfully.'
  });
}));

module.exports = router;
