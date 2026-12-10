
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./config/swagger');

const deviceRoutes = require('./routes/devices');
const readingRoutes = require('./routes/readings');
const summaryRoutes = require('./routes/summary');

const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10kb' }));
app.use(morgan('dev'));

/**
 * @swagger
 * /health:
 *   get:
 *     summary: Check API health
 *     description: Checks whether the WearSync API server is running.
 *     tags:
 *       - Health
 *     responses:
 *       200:
 *         description: API is running successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: WearSync API is running.
 */

app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'WearSync API is running.'
  });
});

// Swagger API documentation
app.use(
  '/api-docs',
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec)
);

// API routes
app.use('/api/devices', deviceRoutes);
app.use('/api/readings', readingRoutes);
app.use('/api/summary', summaryRoutes);

// Error handling
app.use(notFound);
app.use(errorHandler);

module.exports = app;
