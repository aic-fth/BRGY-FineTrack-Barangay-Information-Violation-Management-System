const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const http = require('http');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const { authenticateToken, requireRole } = require('./src/middleware/auth');

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: ['http://localhost:5173', 'http://localhost:5174'],
    credentials: true
  }
});

// Socket.IO authentication middleware
io.use((socket, next) => {
  const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.replace('Bearer ', '');
  
  if (!token) {
    // Allow unauthenticated connections but mark them
    socket.userId = null;
    socket.userRole = 'anonymous';
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.userId = decoded.user_id;
    socket.userRole = decoded.role;
    next();
  } catch (err) {
    console.warn('[Socket Auth Error]', err.message);
    socket.userId = null;
    socket.userRole = 'anonymous';
    next();
  }
});

// Socket.IO connection handler - add to role-based rooms
io.on('connection', (socket) => {
  if (socket.userId && socket.userRole) {
    // Authenticated: join role and user-specific rooms
    socket.join(`role:${socket.userRole}`);
    socket.join(`user:${socket.userId}`);
    console.log(`[Socket] ${socket.userRole}#${socket.userId} connected - rooms: role:${socket.userRole}, user:${socket.userId}`);
  } else {
    // Unauthenticated: join broadcast room only
    socket.join('broadcast');
    console.log(`[Socket] Anonymous connected - room: broadcast`);
  }

  socket.on('disconnect', () => {
    console.log(`[Socket] ${socket.userId || 'Anonymous'} disconnected`);
  });
});

const PORT = process.env.PORT || 5002;

// Middleware
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:5174'], // Frontend dev server
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files statically
const path = require('path');
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Attach io to requests for real-time emitters
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Routes
app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/violations', require('./src/routes/violations'));
app.use('/api/announcements', require('./src/routes/announcements'));
app.use('/api/dashboard', require('./src/routes/dashboard'));
app.use('/api/payments', require('./src/routes/payments'));
app.use('/api/residents', require('./src/routes/residents'));
app.use('/api/resident', require('./src/routes/residents'));  // Singular alias for photo upload
app.use('/api/admin', require('./src/routes/admin'));
app.use('/api/preferences', require('./src/routes/preferences'));
app.use('/api/verify', require('./src/routes/verify'));
app.use('/api/notifications', require('./src/routes/notifications'));
app.use('/api/reports', require('./src/routes/reports'));
app.use('/api/report', require('./src/routes/reports'));  // Singular alias for photo upload

// Basic health check
app.get('/api', (req, res) => {
  res.json({ message: 'BRGY-FineTrack Backend Running' });
});

// JWT-authenticated identity check
app.get('/api/session/me', authenticateToken, (req, res) => {
  res.json({
    user_id: req.user.user_id,
    username: req.user.username,
    role: req.user.role,
    entity_id: req.user.entity_id
  });
});

// Example RBAC-only route for captain analytics access
app.get('/api/session/captain-only', authenticateToken, requireRole(['captain']), (req, res) => {
  res.json({ message: 'Captain-level access granted.' });
});

// No auto-sync to avoid accidental data loss

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

module.exports = { io };

// Trigger nodemon restart
