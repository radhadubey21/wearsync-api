
const express = require('express');
const db = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');

const {
  isPositiveInteger,
  isValidDateOnly
} = require('../utils/validation');

const router = express.Router();


/**
 * @swagger
 * /api/summary/{deviceId}/daily:
 *   get:
 *     summary: Retrieve daily activity summary
 *     description: Calculates daily activity statistics for a registered wearable device. If no date is provided, the current date is used.
 *     tags:
 *       - Summary
 *     parameters:
 *       - in: path
 *         name: deviceId
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: ID of the registered wearable device.
 *         example: 1
 *       - in: query
 *         name: date
 *         required: false
 *         schema:
 *           type: string
 *           format: date
 *         description: Date for which the summary is requested (YYYY-MM-DD). Defaults to the current date.
 *         example: '2026-12-11'
 *     responses:
 *       200:
 *         description: Daily summary retrieved successfully
 *       400:
 *         description: Invalid device ID or date
 *       404:
 *         description: Device not found
 *       500:
 *         description: Internal server error
 */

router.get('/:deviceId/daily', asyncHandler(async (req, res) => {
  const deviceId = Number(req.params.deviceId);

  const date = req.query.date ||
    new Date().toISOString().slice(0, 10);

  // Validate device ID.
  if (!isPositiveInteger(deviceId)) {
    return res.status(400).json({
      success: false,
      message: 'deviceId must be a positive integer.'
    });
  }

  // Validate date.
  if (!isValidDateOnly(date)) {
    return res.status(400).json({
      success: false,
      message: 'date must be a valid calendar date in YYYY-MM-DD format.'
    });
  }

  // Check whether the device exists.
  const [device] = await db.execute(
    `SELECT id, device_name AS deviceName,
            user_name AS userName
     FROM devices WHERE id = ?`,
    [deviceId]
  );

  if (!device.length) {
    return res.status(404).json({
      success: false,
      message: 'Device not found.'
    });
  }

  // Calculate daily statistics.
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
    data: {
      device: device[0],
      date,
      ...rows[0]
    }
  });
}));

module.exports = router;
