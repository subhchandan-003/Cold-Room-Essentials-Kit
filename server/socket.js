/* ------------------------------------------------------------------ *
 *  Socket.IO setup — live UI updates                                   *
 * ------------------------------------------------------------------ */
const { Server } = require('socket.io');
const logger     = require('./utils/logger');

let io = null;

function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: '*', methods: ['GET', 'POST'] },
    pingTimeout: 60000,
  });

  io.on('connection', (socket) => {
    logger.debug(`Socket connected: ${socket.id}`);

    /* Join hub-specific and user-specific rooms */
    socket.on('join:hub', (hubId) => {
      socket.join(`hub:${hubId}`);
      logger.debug(`Socket ${socket.id} joined hub:${hubId}`);
    });

    socket.on('join:user', (userId) => {
      socket.join(`user:${userId}`);
    });

    socket.on('disconnect', () => {
      logger.debug(`Socket disconnected: ${socket.id}`);
    });
  });

  logger.info('Socket.IO initialized');
  return io;
}

function getIO() {
  return io;
}

/**
 * Broadcast a telemetry update to all sockets watching a hub.
 */
function emitZoneUpdate(hubId, zoneData) {
  if (!io) return;
  io.to(`hub:${hubId}`).emit('zone:update', zoneData);
}

/**
 * Broadcast a new alert to hub watchers.
 */
function emitAlert(hubId, alert) {
  if (!io) return;
  io.to(`hub:${hubId}`).emit('alert:new', alert);
}

module.exports = { initSocket, getIO, emitZoneUpdate, emitAlert };
