/* ------------------------------------------------------------------ *
 *  Cold Room Essentials Kit — Express server entry point               *
 * ------------------------------------------------------------------ */
const http       = require('http');
const express    = require('express');
const cors       = require('cors');
const morgan     = require('morgan');
const config     = require('./config');
const connectDB  = require('./config/db');
const { initSocket } = require('./socket');
const errorHandler   = require('./middleware/errorHandler');
const logger         = require('./utils/logger');

/* ── Express app ──────────────────────────────────────────────────── */
const app = express();

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(morgan('short'));

/* ── Health check ─────────────────────────────────────────────────── */
app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date() }));

/* ── API routes ───────────────────────────────────────────────────── */
app.use('/api/auth',       require('./routes/auth'));
app.use('/api/hubs',       require('./routes/hubs'));
app.use('/api/zones',      require('./routes/zones'));
app.use('/api/devices',    require('./routes/devices'));
app.use('/api/telemetry',  require('./routes/telemetry'));
app.use('/api/alerts',     require('./routes/alerts'));
app.use('/api/exceptions', require('./routes/exceptions'));
app.use('/api/evidence',   require('./routes/evidence'));
app.use('/api/audit',      require('./routes/audit'));

/* ── Serve React build in production ──────────────────────────────── */
if (config.env === 'production') {
  const path = require('path');
  app.use(express.static(path.join(__dirname, '..', 'client', 'build')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'client', 'build', 'index.html'));
  });
}

/* ── Error handler ────────────────────────────────────────────────── */
app.use(errorHandler);

/* ── Start ────────────────────────────────────────────────────────── */
const server = http.createServer(app);
initSocket(server);

connectDB().then(() => {
  server.listen(config.port, () => {
    logger.info(`Cold Room Essentials Kit API → http://localhost:${config.port}`);
  });
});

module.exports = app;   // for testing
