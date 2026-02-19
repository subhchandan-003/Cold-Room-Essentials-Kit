/* ------------------------------------------------------------------ *
 *  Rules evaluation background worker (Bull queue)                     *
 * ------------------------------------------------------------------ */
require('dotenv').config();
const Queue     = require('bull');
const mongoose  = require('mongoose');
const config    = require('../config');
const getRedis  = require('../config/redis');
const rulesService      = require('../services/rulesService');
const exceptionService  = require('../services/exceptionService');
const notificationService = require('../services/notificationService');
const Hub       = require('../models/Hub');
const Alert     = require('../models/Alert');
const logger    = require('../utils/logger');

/* ── Connect to MongoDB ───────────────────────────────────────────── */
mongoose.connect(config.mongo.uri, { maxPoolSize: 5 })
  .then(() => logger.info('[Worker] MongoDB connected'))
  .catch((err) => { logger.error('[Worker] Mongo error', err); process.exit(1); });

/* ── Redis client ─────────────────────────────────────────────────── */
const redis = getRedis();

/* ── Rules evaluation queue ───────────────────────────────────────── */
const rulesQueue = new Queue('rules-evaluation', { createClient: () => getRedis() });

rulesQueue.process(async (job) => {
  const { hubId } = job.data;
  logger.info(`[Worker] Evaluating rules for hub ${hubId}`);

  try {
    const results = await rulesService.evaluateRulesForHub(hubId);

    // For every new critical alert, escalate and open exception
    for (const zoneResult of results) {
      for (const alert of zoneResult.alerts) {
        if (alert && alert.severity === 'critical') {
          const hub = await Hub.findOne({ hubId }).lean();
          const contacts = (hub?.escalationContacts || []).filter((c) => c.role === 'operator');
          await notificationService.escalate(alert, 1, contacts);
          await exceptionService.createFromAlert(alert.alertId);
        }
      }
    }

    // Auto-resolve cleared alerts
    await rulesService.autoResolveCleared();
  } catch (err) {
    logger.error(`[Worker] Rules evaluation error for hub ${hubId}:`, err);
    throw err;
  }
});

/* ── Escalation timer queue ───────────────────────────────────────── */
const escalationQueue = new Queue('escalation-check', { createClient: () => getRedis() });

escalationQueue.process(async () => {
  logger.info('[Worker] Running escalation sweep');
  const now = new Date();

  // Find open alerts past SLA
  const overdue = await Alert.find({
    status: { $in: ['open', 'acknowledged'] },
    slaDeadline: { $lt: now },
  });

  for (const alert of overdue) {
    const hub = await Hub.findOne({ hubId: alert.hubId }).lean();
    if (!hub) continue;

    if (alert.escalationLevel === 1) {
      // Escalate to L2 — supervisor
      alert.escalationLevel = 2;
      alert.slaDeadline = new Date(now.getTime() + config.escalation.l2 * 60 * 1000);
      alert.status = 'escalated';
      await alert.save();
      const contacts = (hub.escalationContacts || []).filter((c) => c.role === 'supervisor');
      await notificationService.escalate(alert, 2, contacts);
      logger.warn(`Alert ${alert.alertId} escalated to L2`);

    } else if (alert.escalationLevel === 2) {
      // Escalate to L3 — regional ops
      alert.escalationLevel = 3;
      alert.slaDeadline = new Date(now.getTime() + config.escalation.l3 * 60 * 1000);
      await alert.save();
      const contacts = (hub.escalationContacts || []).filter((c) => c.role === 'regional_ops');
      await notificationService.escalate(alert, 3, contacts);
      await exceptionService.createFromAlert(alert.alertId);
      logger.warn(`Alert ${alert.alertId} escalated to L3 — exception ticket created`);
    }
  }
});

// Run escalation sweep every 2 minutes
escalationQueue.add({}, { repeat: { every: 2 * 60 * 1000 } });

logger.info('[Worker] Rules worker started — listening for jobs');
