# WearSync — Wearable Device Data Management API

A backend REST API that simulates how wearable devices send activity data to a cloud service. Built using Node.js, Express.js and MySQL.

> **Project scope:** WearSync currently uses simulated wearable device readings. It does not connect to physical Noise hardware, Bluetooth or external wearable APIs.

## Features

- Register, retrieve, update and delete simulated wearable devices.
- Ingest step count, heart-rate and calorie readings.
- Retrieve historical readings using device ID and date filters.
- Support pagination with configurable page sizes.
- Filter readings using date ranges.
- Generate daily activity summaries.
- Validate incoming requests and return consistent JSON error responses.
- Use parameterised SQL queries to prevent SQL injection.
- Automatically remove associated readings when a device is deleted using MySQL foreign-key cascading.
- Automated API tests using Jest and Supertest.

## Tech Stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | REST API framework |
| MySQL 8 | Relational database |
| mysql2 | MySQL database connectivity |
| Jest | Automated testing |
| Supertest | HTTP endpoint testing |
| Docker Compose | Local MySQL setup |
| Postman | API testing |
| Git & GitHub | Version control |

## Requirements

- Node.js 18 or later
- npm
- Docker Desktop (recommended) or MySQL 8
- Git

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/radhadubey21/wearsync-api.git
cd wearsync-api
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file using the example configuration:

```powershell
Copy-Item .env.example .env
```

Update the database credentials in `.env` if required.

**Never commit your `.env` file or expose database credentials publicly.**

### 4. Start MySQL using Docker

```bash
docker compose up -d
```

### 5. Create the database tables

On Windows PowerShell:

```powershell
Get-Content database/schema.sql | docker exec -i wearsync-mysql mysql -uwearsync_user -pwearsync_password wearsync
```

### 6. Insert sample data

```bash
npm run seed
```

### 7. Start the development server

```bash
npm run dev
```

The API will be available at:

`http://localhost:3000`

Health check:

`GET http://localhost:3000/health`

## API Reference

All endpoints return JSON responses.

Successful responses generally contain `success: true`, while error responses contain `success: false`.

### 1. Health Check

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Check API availability |

### 2. Device Management

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/devices` | Register a new device |
| GET | `/api/devices` | Retrieve all registered devices |
| GET | `/api/devices/:id` | Retrieve a specific device |
| PUT | `/api/devices/:id` | Update device information |
| DELETE | `/api/devices/:id` | Delete a device and associated readings |

#### Register a device

`POST /api/devices`

Request body:

```json
{
  "deviceName": "Noise ColorFit Demo",
  "deviceType": "smartwatch",
  "userName": "Demo User"
}
```

#### Update a device

`PUT /api/devices/1`

Request body:

```json
{
  "deviceName": "Updated Noise Watch",
  "deviceType": "smartwatch",
  "userName": "Demo User"
}
```

#### Retrieve a device

`GET /api/devices/1`

#### Delete a device

`DELETE /api/devices/1`

Deleting a device also deletes its associated readings through the database's `ON DELETE CASCADE` constraint.

### 3. Reading Management

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/readings` | Submit a wearable reading |
| GET | `/api/readings` | Retrieve readings with filters and pagination |

#### Submit a reading

`POST /api/readings`

Request body:

```json
{
  "deviceId": 1,
  "steps": 2500,
  "heartRate": 82,
  "caloriesBurned": 105.5,
  "recordedAt": "2026-12-11 10:30:00"
}
```

`recordedAt` is optional. If omitted, the server uses the current time.

Validation rules:

- Steps cannot be negative.
- Calories burned cannot be negative.
- Heart rate, when provided, must be between 30 and 220 bpm.
- The referenced device must exist.

#### Retrieve readings

`GET /api/readings`

Supported query parameters:

| Parameter | Description |
|---|---|
| deviceId | Filter readings by device |
| date | Retrieve readings for a specific date |
| startDate | Start of a date range |
| endDate | End of a date range |
| page | Page number (default: 1) |
| limit | Records per page (default: 50, maximum: 100) |

Example:

```http
GET /api/readings?deviceId=1&page=1&limit=25
```

Date filter:

```http
GET /api/readings?deviceId=1&date=2026-12-11
```

Date-range filter:

```http
GET /api/readings?deviceId=1&startDate=2026-12-01&endDate=2026-12-11
```

The exact date filter and date-range filter cannot be used together. Both `startDate` and `endDate` must be provided.

The paginated response includes:

- `currentPage`
- `pageSize`
- `totalRecords`
- `totalPages`
- `hasNextPage`
- `hasPreviousPage`

### 4. Daily Activity Summary

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/summary/:deviceId/daily` | Generate a daily activity summary |

Example:

`GET /api/summary/1/daily?date=2026-12-11`

The response includes:

- Total steps
- Total calories burned
- Average heart rate
- Number of readings

If the date is omitted, the server uses the current UTC date.

## Automated Testing

WearSync uses Jest and Supertest to test API endpoints.

Run the test suite:

```bash
npm test
```

The automated test suite currently contains **26 tests** covering:

- Health checks and unknown routes.
- Device registration and retrieval.
- Device updates and deletion.
- Reading creation and retrieval.
- Input validation.
- Invalid IDs and missing resources.
- Pagination and date-range filtering.
- Daily activity summaries.

## Database Design

The application uses two relational tables:

**devices**

Stores registered simulated wearable devices.

**readings**

Stores time-stamped activity measurements linked to devices through a foreign key.

Database optimisations include:

- Primary keys for unique record identification.
- Foreign-key constraints for referential integrity.
- `ON DELETE CASCADE` for associated reading deletion.
- An index on `(device_id, recorded_at)` to support device and time-based queries.

## Project Structure

```text
wearsync-api/
├── database/
│   └── schema.sql
├── postman/
│   └── WearSync.postman_collection.json
├── src/
│   ├── config/
│   ├── middleware/
│   ├── routes/
│   │   ├── devices.js
│   │   ├── readings.js
│   │   └── summary.js
│   ├── utils/
│   │   ├── asyncHandler.js
│   │   └── validation.js
│   ├── app.js
│   ├── seed.js
│   └── server.js
├── tests/
│   └── api.test.js
├── .env.example
├── .gitignore
├── docker-compose.yml
├── package.json
└── README.md
```

## Future Improvements

- Implement user authentication and authorisation.
- Add rate limiting and improved API security.
- Integrate real wearable-device data ingestion.
- Introduce API documentation using Swagger/OpenAPI.
- Add deployment and production monitoring.

## Learning Outcomes

This project demonstrates practical implementation of:

- REST API development using Express.js.
- CRUD operations and HTTP methods.
- Relational database modelling using MySQL.
- SQL queries and database relationships.
- Request validation and error handling.
- Pagination and date-based filtering.
- Asynchronous JavaScript and middleware.
- Automated API testing using Jest and Supertest.
- Version control and local development using Git, GitHub and Docker.

---

**Developed as a backend engineering learning project.**
