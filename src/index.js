import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import { startAllSessions } from './bot/sessionManager.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('dashboard'));

// Health check
app.get('/', (req, res) => {
  res.send('✅ WhatsApp BaaS Server is running!');
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// === API ROUTES ===
import businessesRouter from './api/businesses.js';
app.use('/api/businesses', businessesRouter);

import authRouter from './api/auth.js';
app.use('/api/auth', authRouter);

// TODO: Later we will add more routes

import menuRouter from './api/menu.js';
app.use('/api/menu', menuRouter);

import ordersRouter from './api/orders.js';
app.use('/api/orders', ordersRouter);

// Connect to MongoDB and start everything
async function startServer() {
  if (!process.env.MONGODB_URI || process.env.MONGODB_URI.includes('<username>')) {
    console.error('❌ Please set a valid MONGODB_URI in .env file');
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB Atlas');

    await startAllSessions();
    console.log('✅ All active Baileys sessions started');

    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log('📱 Multi-tenant WhatsApp BaaS ready!');
      console.log('📡 API available at: http://localhost:' + PORT + '/api');
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

startServer();

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\nShutting down gracefully...');
  await mongoose.connection.close();
  process.exit(0);
});
