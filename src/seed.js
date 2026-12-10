require('dotenv').config();
const db = require('./config/db');

async function seed() {
  try {
    const [existing] = await db.execute('SELECT id FROM devices WHERE device_name = ?', ['WearSync Demo Watch']);
    let deviceId;

    if (existing.length) {
      deviceId = existing[0].id;
    } else {
      const [device] = await db.execute(
        'INSERT INTO devices (device_name, device_type, user_name) VALUES (?, ?, ?)',
        ['WearSync Demo Watch', 'smartwatch', 'Demo User']
      );
      deviceId = device.insertId;
    }

    const [count] = await db.execute('SELECT COUNT(*) AS total FROM readings WHERE device_id = ?', [deviceId]);
    if (count[0].total === 0) {
      const now = new Date();
      const samples = [
        [1200, 72, 45.5], [1850, 78, 62.0], [2400, 81, 78.5],
        [3100, 76, 95.0], [4200, 88, 130.0], [5100, 82, 165.5]
      ];
      for (let i = 0; i < samples.length; i++) {
        const recordedAt = new Date(now.getTime() - (samples.length - i) * 60 * 60 * 1000);
        await db.execute(
          'INSERT INTO readings (device_id, steps, heart_rate, calories_burned, recorded_at) VALUES (?, ?, ?, ?, ?)',
          [deviceId, ...samples[i], recordedAt]
        );
      }
    }

    console.log(`Seed complete. Demo device ID: ${deviceId}`);
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
}

seed();
