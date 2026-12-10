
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
 * /api/readings:
 *   post:
 *     summary: Record a wearable activity reading
 *     description: Adds a simulated activity reading for an existing registered device.
 *     tags:
 *       - Readings
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - deviceId
 *             properties:
 *               deviceId:
 *                 type: integer
 *                 example: 1
 *               steps:
 *                 type: integer
 *                 minimum: 0
 *                 default: 0
 *                 example: 2500
 *               heartRate:
 *                 type: integer
 *                 nullable: true
 *                 minimum: 30
 *                 maximum: 220
 *                 example: 82
 *               caloriesBurned:
 *                 type: number
 *                 minimum: 0
 *                 default: 0
 *                 example: 120.5
 *               recordedAt:
 *                 type: string
 *                 format: date-time
 *                 example: '2026-12-11T08:30:00.000Z'
 *     responses:
 *       201:
 *         description: Reading recorded successfully
 *       400:
 *         description: Invalid reading details
 *       404:
 *         description: Device not found
 *       500:
 *         description: Internal server error
 */

router.post('/', asyncHandler(async (req, res) => {
  const {
    deviceId,
    steps = 0,
    heartRate = null,
    caloriesBurned = 0,
    recordedAt
  } = req.body;

  const parsedDeviceId = Number(deviceId);
  const parsedSteps = Number(steps);
  const parsedHeartRate =
    heartRate === null ? null : Number(heartRate);
  const parsedCalories = Number(caloriesBurned);

  const timestamp = recordedAt === undefined
    ? new Date()
    : new Date(recordedAt);

  if (!isPositiveInteger(parsedDeviceId)) {
    return res.status(400).json({
      success: false,
      message: 'deviceId must be a positive integer.'
    });
  }

  if (
    steps === '' ||
    !Number.isInteger(parsedSteps) ||
    parsedSteps < 0
  ) {
    return res.status(400).json({
      success: false,
      message: 'steps must be a non-negative integer.'
    });
  }

  if (
    heartRate !== null &&
    (heartRate === '' ||
      !Number.isInteger(parsedHeartRate) ||
      parsedHeartRate < 30 ||
      parsedHeartRate > 220)
  ) {
    return res.status(400).json({
      success: false,
      message: 'heartRate must be null or an integer between 30 and 220.'
    });
  }

  if (
    caloriesBurned === '' ||
    !Number.isFinite(parsedCalories) ||
    parsedCalories < 0
  ) {
    return res.status(400).json({
      success: false,
      message: 'caloriesBurned must be a non-negative number.'
    });
  }

  if (
    (recordedAt !== undefined &&
      typeof recordedAt !== 'string') ||
    Number.isNaN(timestamp.getTime())
  ) {
    return res.status(400).json({
      success: false,
      message: 'recordedAt must be a valid date and time.'
    });
  }

  const [device] = await db.execute(
    'SELECT id FROM devices WHERE id = ?',
    [parsedDeviceId]
  );

  if (!device.length) {
    return res.status(404).json({
      success: false,
      message: 'Device not found.'
    });
  }

  const [result] = await db.execute(
    `INSERT INTO readings
     (device_id, steps, heart_rate, calories_burned, recorded_at)
     VALUES (?, ?, ?, ?, ?)`,
    [
      parsedDeviceId,
      parsedSteps,
      parsedHeartRate,
      parsedCalories,
      timestamp
    ]
  );

  const [rows] = await db.execute(
    `SELECT id, device_id AS deviceId,
            steps, heart_rate AS heartRate,
            calories_burned AS caloriesBurned,
            recorded_at AS recordedAt
     FROM readings WHERE id = ?`,
    [result.insertId]
  );

  res.status(201).json({
    success: true,
    data: rows[0]
  });
}));


/**
 * @swagger
 * /api/readings:
 *   get:
 *     summary: Retrieve wearable activity readings
 *     description: Returns readings with pagination and optional device and date filters.
 *     tags:
 *       - Readings
 *     parameters:
 *       - in: query
 *         name: deviceId
 *         schema:
 *           type: integer
 *           minimum: 1
 *         required: false
 *         description: Filter readings by device ID.
 *         example: 1
 *       - in: query
 *         name: date
 *         schema:
 *           type: string
 *           format: date
 *         required: false
 *         description: Retrieve readings for one calendar date (YYYY-MM-DD).
 *         example: '2026-12-11'
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *         required: false
 *         description: Start of the date range, inclusive. Must be used with endDate.
 *         example: '2026-12-01'
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *         required: false
 *         description: End of the date range, inclusive. Must be used with startDate.
 *         example: '2026-12-11'
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         required: false
 *         description: Page number.
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 50
 *         required: false
 *         description: Number of readings per page.
 *     responses:
 *       200:
 *         description: Readings retrieved successfully
 *       400:
 *         description: Invalid pagination or filter parameters
 *       500:
 *         description: Internal server error
 */

router.get('/', asyncHandler(async (req, res) => {
  const {
    deviceId,
    date,
    startDate,
    endDate
  } = req.query;

  const pageValue = req.query.page ?? '1';
  const limitValue = req.query.limit ?? '50';

  // Validate page number.
  if (
    typeof pageValue !== 'string' ||
    !/^\d+$/.test(pageValue) ||
    !isPositiveInteger(Number(pageValue))
  ) {
    return res.status(400).json({
      success: false,
      message: 'page must be a positive integer.'
    });
  }

  const page = Number(pageValue);

  if (!Number.isSafeInteger(page)) {
    return res.status(400).json({
      success: false,
      message: 'page is too large.'
    });
  }

  // Validate page size.
  if (
    typeof limitValue !== 'string' ||
    !/^\d+$/.test(limitValue) ||
    !Number.isInteger(Number(limitValue)) ||
    Number(limitValue) < 1 ||
    Number(limitValue) > 100
  ) {
    return res.status(400).json({
      success: false,
      message: 'limit must be an integer between 1 and 100.'
    });
  }

  const limit = Number(limitValue);
  const offset = (page - 1) * limit;

  if (!Number.isSafeInteger(offset)) {
    return res.status(400).json({
      success: false,
      message: 'Requested page is too large.'
    });
  }

  const conditions = [];
  const params = [];

  // Optional device filter.
  if (deviceId !== undefined) {
    const parsedDeviceId = Number(deviceId);

    if (!isPositiveInteger(parsedDeviceId)) {
      return res.status(400).json({
        success: false,
        message: 'deviceId must be a positive integer.'
      });
    }

    conditions.push('device_id = ?');
    params.push(parsedDeviceId);
  }

  // Exact date and date range cannot be combined.
  if (
    date !== undefined &&
    (startDate !== undefined || endDate !== undefined)
  ) {
    return res.status(400).json({
      success: false,
      message: 'Use either date or a startDate/endDate range, not both.'
    });
  }

  // Optional exact-date filter.
  if (date !== undefined) {
    if (!isValidDateOnly(date)) {
      return res.status(400).json({
        success: false,
        message: 'date must be a valid calendar date in YYYY-MM-DD format.'
      });
    }

    conditions.push(
      'recorded_at >= ? AND recorded_at < DATE_ADD(?, INTERVAL 1 DAY)'
    );

    params.push(date, date);
  }

  // Optional date-range filter.
  if (startDate !== undefined || endDate !== undefined) {
    if (
      !isValidDateOnly(startDate) ||
      !isValidDateOnly(endDate)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Both startDate and endDate must be valid dates in YYYY-MM-DD format.'
      });
    }

    if (startDate > endDate) {
      return res.status(400).json({
        success: false,
        message: 'startDate cannot be later than endDate.'
      });
    }

    conditions.push(
      'recorded_at >= ? AND recorded_at < DATE_ADD(?, INTERVAL 1 DAY)'
    );

    params.push(startDate, endDate);
  }

  const whereClause = conditions.length
    ? `WHERE ${conditions.join(' AND ')}`
    : '';

  // First, count all matching records.
  const [countRows] = await db.execute(
    `SELECT COUNT(*) AS totalRecords
     FROM readings
     ${whereClause}`,
    params
  );

  const totalRecords = Number(countRows[0].totalRecords);
  const totalPages = Math.ceil(totalRecords / limit);

  // Then retrieve only the requested page.
  const [rows] = await db.execute(
    `SELECT id, device_id AS deviceId,
            steps, heart_rate AS heartRate,
            calories_burned AS caloriesBurned,
            recorded_at AS recordedAt
     FROM readings
     ${whereClause}
     ORDER BY recorded_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  res.json({
    success: true,
    pagination: {
      currentPage: page,
      pageSize: limit,
      totalRecords,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1
    },
    count: rows.length,
    data: rows
  });
}));

module.exports = router;
