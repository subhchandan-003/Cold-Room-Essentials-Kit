import { io } from 'socket.io-client';

let socket = null;

export function getSocket() {
  if (!socket) {
    socket = io(window.location.origin, { transports: ['websocket', 'polling'] });
  }
  return socket;
}

export function joinHub(hubId) {
  const s = getSocket();
  s.emit('join:hub', hubId);
}

export function joinUser(userId) {
  const s = getSocket();
  s.emit('join:user', userId);
}
