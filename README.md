# WearSync — Wearable Device Data Management API

A beginner-friendly backend project that simulates how a wearable device sends activity data to a cloud service. Built with Node.js, Express and MySQL.

> **Scope:** This project uses simulated device readings. It does not connect to physical Noise hardware or use Bluetooth.

## Features

- Register and list simulated wearable devices.
- Ingest step count, heart-rate and calorie readings.
- Retrieve readings with optional device/date filters and a bounded result limit.
- Generate a daily activity summary.
- Validate incoming data and return consistent JSON errors.
- Use parameterised SQL queries to avoid SQL injection.
- Store configuration outside source code using environment variables.

## Tech stack

Node.js, Express.js, MySQL 8, mysql2, REST API, Postman, Docker Compose.

## Requirements

- Node.js 18+
- Docker Desktop (recommended for running MySQL), or a local MySQL 8 server
- npm

## Run locally

1. Clone the repository and enter the folder:

   ```bash
   git clone https://github.com/YOUR-USERNAME/wearsync-api.git
   cd wearsync-api
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create your environment file:

   ```bash
   cp .env.example .env
   ```

   On Windows PowerShell, use `Copy-Item .env.example .env`.

4. Start MySQL using Docker:

   ```bash
   docker compose up -d
   ```

5. Create the tables:

   ```bash
   # macOS/Linux
   docker exec -i wearsync-mysql mysql -uwearsync_user -pwearsync_password wearsync < database/schema.sql

   # Windows PowerShell
   Get-Content database/schema.sql | docker exec -i wearsync-mysql mysql -uwearsync_user -pwearsync_password wearsync
   ```

6. Seed sample device data:

   ```bash
   npm run seed
   ```

7. Start the API:

   ```bash
   npm run dev
   ```

The server runs at `http://localhost:3000`.

## API reference

All responses are JSON. Successful responses use `success: true`; errors use `success: false`.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Check API status |
| POST | `/api/devices` | Register a device |
| GET | `/api/devices` | List devices and reading counts |
| POST | `/api/readings` | Submit a wearable reading |
| GET | `/api/readings` | Retrieve readings |
| GET | `/api/summary/:deviceId/daily` | Get daily totals and average heart rate |

### Register a device

`POST /api/devices`

```json
{
  "deviceName": "Noise ColorFit Demo",
  "deviceType": "smartwatch",
  "userName": "Demo User"
}
```

### Submit a reading

`POST /api/readings`

```json
{
  "deviceId": 1,
  "steps": 2500,
  "heartRate": 82,
  "caloriesBurned": 105.5
}
```

`recordedAt` is optional. If omitted, the server uses the current time. Heart rate must be between 30 and 220 bpm; steps and calories cannot be negative.

### Retrieve readings

`GET /api/readings?deviceId=1&date=2026-12-11&limit=25`

All query parameters are optional. `limit` defaults to 50 and is capped at 100.

### Daily summary

`GET /api/summary/1/daily?date=2026-12-11`

Returns total steps, total calories, average heart rate and number of readings for the selected device and date. If date is omitted, the server uses the current UTC date.

## Example curl commands

```bash
curl http://localhost:3000/health

curl -X POST http://localhost:3000/api/devices \
  -H "Content-Type: application/json" \
  -d '{"deviceName":"Noise ColorFit Demo","deviceType":"smartwatch","userName":"Demo User"}'

curl http://localhost:3000/api/devices

curl -X POST http://localhost:3000/api/readings \
  -H "Content-Type: application/json" \
  -d '{"deviceId":1,"steps":2500,"heartRate":82,"caloriesBurned":105.5}'

curl http://localhost:3000/api/readings?deviceId=1
curl http://localhost:3000/api/summary/1/daily
```

## Database design

- `devices`: one record per simulated wearable.
- `readings`: time-stamped measurements linked to a device through a foreign key.
- An index on `(device_id, recorded_at)` supports device/time-based reading retrieval.

## Project structure

```text
wearsync-api/
├── database/
│   └── schema.sql
├── postman/
│   └── WearSync.postman_collection.json
├── src/
│   ├── config/db.js
│   ├── middleware/
│   ├── routes/
│   ├── utils/
│   ├── app.js
│   ├── seed.js
│   └── server.js
├── .env.example
├── .gitignore
├── docker-compose.yml
├── package.json
└── README.md
```

## Possible next improvements

- Add authentication and per-user authorisation.
- Add pagination for historical readings.
- Add automated integration tests.
- Add device-to-cloud ingestion authentication and rate limiting.
- Add a Bluetooth/mobile client that sends real device readings.

## Learning outcomes

This project is intended to demonstrate REST API design, request validation, relational database modelling, parameterised SQL, asynchronous JavaScript, error handling and local development with Docker.
