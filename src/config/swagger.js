
const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',

    info: {
      title: 'WearSync API',
      version: '1.0.0',
      description:
        'REST API for managing simulated wearable devices and activity readings.'
    },

    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Local development server'
      }
    ]
  },

  // Scan route files for Swagger documentation.
  apis: [
  './src/routes/*.js',
  './src/app.js'
]
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
