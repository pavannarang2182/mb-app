require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const propertyRoutes = require('./routes/properties');
const tenantRoutes = require('./routes/tenants');
const accountingRoutes = require('./routes/accounting');
const maintenanceRoutes = require('./routes/maintenance');
const dashboardRoutes = require('./routes/dashboard');
const apiKeyRoutes = require('./routes/apiKeys');
const apiKeyAuth = require('./middleware/apiKeyAuth');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000' }));
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'TenantPeak API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// Internal routes (session-based auth in production)
app.use('/api/properties', propertyRoutes);
app.use('/api/tenants', tenantRoutes);
app.use('/api/accounting', accountingRoutes);
app.use('/api/maintenance', maintenanceRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/api-keys', apiKeyRoutes);

// External API routes (API key auth) - single API for customer websites
app.use('/api/v1/properties', apiKeyAuth, propertyRoutes);
app.use('/api/v1/tenants', apiKeyAuth, tenantRoutes);
app.use('/api/v1/accounting', apiKeyAuth, accountingRoutes);
app.use('/api/v1/maintenance', apiKeyAuth, maintenanceRoutes);
app.use('/api/v1/dashboard', apiKeyAuth, dashboardRoutes);

// Error handling
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`API server running on port ${PORT}`);
});

module.exports = app;
