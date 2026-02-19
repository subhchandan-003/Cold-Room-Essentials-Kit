/* ------------------------------------------------------------------ *
 *  Notification service (pluggable — console + in-app for MVP)         *
 * ------------------------------------------------------------------ */
const logger = require('../utils/logger');

/**
 * Dispatch a notification.
 * In MVP this logs to console and can push via WebSocket.
 * Later: SMS / WhatsApp / email adapters.
 */
async function notify({ channel = 'console', recipientId, recipientName, title, body, meta = {} }) {
  // Console / log channel (always)
  logger.info(`[NOTIFY → ${recipientName || recipientId}] ${title}: ${body}`);

  // In-app channel — the WebSocket emitter picks these up
  if (channel === 'socket' || channel === 'all') {
    const { getIO } = require('../socket');
    const io = getIO();
    if (io) {
      io.to(`user:${recipientId}`).emit('notification', { title, body, meta, ts: new Date() });
    }
  }

  // TODO: SMS adapter, email adapter
}

/**
 * Send escalation notification for an alert.
 */
async function escalate(alert, level, contacts) {
  const levelLabel = `L${level}`;
  for (const c of contacts) {
    await notify({
      channel: 'all',
      recipientId: c.userId || c.email,
      recipientName: c.name,
      title: `[${levelLabel}] Cold-room alert ${alert.alertId}`,
      body: `${alert.type} in zone ${alert.zoneId} — ${alert.currentValue}. Please respond.`,
      meta: { alertId: alert.alertId, level },
    });
  }
}

module.exports = { notify, escalate };
