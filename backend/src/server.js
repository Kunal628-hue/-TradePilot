import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import tradeRoutes from './routes/trades.js';
import marketRoutes from './routes/market.js';
import portfolioRoutes from './routes/portfolio.js';
import watchlistRoutes from './routes/watchlist.js';
import alertRoutes from './routes/alerts.js';
import { MarketFeedService } from './services/MarketFeedService.js';
import { authMiddleware } from './middleware/auth.js';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  },
});

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/trades', authMiddleware, tradeRoutes);
app.use('/api/market', marketRoutes);
app.use('/api/portfolio', authMiddleware, portfolioRoutes);
app.use('/api/watchlist', authMiddleware, watchlistRoutes);
app.use('/api/alerts', authMiddleware, alertRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Initialize market feed service
const marketFeed = new MarketFeedService(io);
marketFeed.start();

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);

  socket.on('subscribe', (symbols) => {
    if (Array.isArray(symbols)) {
      symbols.forEach((sym) => socket.join(`price:${sym}`));
    }
  });

  socket.on('unsubscribe', (symbols) => {
    if (Array.isArray(symbols)) {
      symbols.forEach((sym) => socket.leave(`price:${sym}`));
    }
  });

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => {
  console.log(`🚀 TradePilot Backend running on port ${PORT}`);
});
