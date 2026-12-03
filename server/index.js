import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

import path from 'path';
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

// --- Route imports ---
import stockRoutes from './routes/stock.js';
import productRoutes from './routes/products.js';
import vendorRoutes from './routes/vendors.js';
import inventoryRoutes from './routes/inventory.js';
import rollsRoutes from './routes/rolls.js';
import transactionRoutes from './routes/transactions.js';
import dashboardRoutes from './routes/dashboard.js';
import enquiryRoutes from './routes/enquiries.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGODB_URI || '';

// --- Middleware ---
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());

// --- Routes ---
app.use('/api/stock', stockRoutes);
app.use('/api/products', productRoutes);
app.use('/api/vendors', vendorRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/rolls', rollsRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/enquiries', enquiryRoutes);

// Health-check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date() });
});

// Central error middleware
app.use(errorHandler);

// Async start to ensure DB connection before server listens
async function startServer() {
  if (!MONGO_URI) {
    console.error('Fatal: MONGODB_URI is missing.');
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGO_URI, { dbName: 'motobond_inventory' });
    console.log('MongoDB connected');
    app.listen(PORT, () => {
      console.log(`Server listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  startServer();
}

export { app, startServer };
export default app;
