import { io } from 'socket.io-client';

let socket = null;

export const initSocket = (userId) => {
  if (!socket) {
    socket = io(import.meta.env.VITE_SOCKET_URL || undefined, {
      transports: ['websocket', 'polling'],
    });
    socket.on('connect', () => {
      if (userId) {
        socket.emit('register-user', userId);
      }
    });
  }
  return socket;
};

export const joinShipmentRoom = (socket, shipmentId) => {
  if (socket) socket.emit('join-shipment-room', shipmentId);
};

export const updateLocation = (socket, { shipmentId, latitude, longitude, currentLocation }) => {
  if (socket) socket.emit('update-location', { shipmentId, latitude, longitude, currentLocation });
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};