const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const dotenv = require('dotenv');

// Routes
const authRoutes = require('./routes/auth');
const foodRoutes = require('./routes/food');
const mealRoutes = require('./routes/meals');
const analyticsRoutes = require('./routes/analytics');
const aiRoutes = require('./routes/ai');
const waterRoutes = require('./routes/water');

dotenv.config();

const app = express();
const server = http.createServer(app);

// Allow any origin on Render (frontend domain changes with each deploy in free tier)
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'] }
});

app.use(cors({ origin: '*', credentials: false }));
app.use(express.json({ limit: '10mb' }));

// Set io globally so routes can emit events
app.set('io', io);

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  socket.on('joinUserRoom', (userId) => {
    socket.join(`user_${userId}`);
    console.log(`Socket ${socket.id} joined user_${userId}`);
  });
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/foods', foodRoutes);
app.use('/api/meals', mealRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/water', waterRoutes);

// Health check — Render pings this to confirm service is up
app.get('/health', (req, res) => res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() }));

const PORT = process.env.PORT || 4000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`NutriVision Backend running on port ${PORT}`);
});
