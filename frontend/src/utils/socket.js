import { io } from 'socket.io-client';

// Dynamically determine backend URL based on environment or current location
const getSocketUrl = () => {
  // Use environment variable if available
  if (import.meta.env.VITE_SOCKET_URL) {
    return import.meta.env.VITE_SOCKET_URL;
  }
  
  // Fallback: Connect to backend on same host but port 5002
  // This works for both localhost:5173 and localhost:5174
  return `http://${window.location.hostname}:5002`;
};

const SOCKET_URL = getSocketUrl();

let socket = null;

export function getSocket() {
  // Ensure we only create the connection once
  if (!socket) {
    // Retrieve JWT from localStorage
    const token = localStorage.getItem('token');

    socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'], // Use websocket with polling fallback
      autoConnect: true,
      reconnectionAttempts: 5,
      auth: {
        token: token || null
      }
    });

    // Add basic connection logging for debugging
    socket.on('connect', () => {
      console.log(`[Socket.IO] Connected to ${SOCKET_URL} with role: ${token ? 'authenticated' : 'anonymous'}`);
    });
    socket.on('disconnect', (reason) => {
      console.log(`[Socket.IO] Disconnected: ${reason}`);
    });
    socket.on('connect_error', (err) => {
      console.error(`[Socket.IO] Connection Error:`, err);
    });
  }
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
    console.log('Socket disconnected and cleared');
  }
}