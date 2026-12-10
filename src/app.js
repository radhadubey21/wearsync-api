const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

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

app.get('/health', (req, res) => {
  res.json({ success: true, message: 'WearSync API is running.' });
});

app.use('/api/devices', deviceRoutes);
app.use('/api/readings', readingRoutes);
app.use('/api/summary', summaryRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
