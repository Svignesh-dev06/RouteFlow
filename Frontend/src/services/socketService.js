import { io } from 'socket.io-client';

let socket = null;
let socketError = null;

export const initSocket = (userId) => {
  if (!socket) {
    try {
      const backendUrl = import.meta.env.VITE_SOCKET_URL || 'https://route-flow-4xv3.vercel.app';
      socket = io(backendUrl, {
        transports: ['websocket', 'polling'],
        timeout: 5000,
      });
      socket.on('connect', () => {
        socketError = null;
        if (userId) {
          socket.emit('register-user', userId);
        }
      });
      socket.on('connect_error', (err) => {
        socketError = err.message;
        console.warn('Socket.io not available on backend (Vercel serverless limitation):', err.message);
      });
    } catch (err) {
      socketError = err.message;
      console.warn('Socket.io initialization failed:', err.message);
    }
  }
  return socket;
};

export const joinShipmentRoom = (socket, shipmentId) => {
  if (socket && !socketError) socket.emit('join-shipment-room', shipmentId);
};

export const updateLocation = (socket, { shipmentId, latitude, longitude, currentLocation }) => {
  if (socket && !socketError) socket.emit('update-location', { shipmentId, latitude, longitude, currentLocation });
};

export const getSocket = () => socket;

export const getSocketError = () => socketError;

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export const isSocketAvailable = () => socket && !socketError;